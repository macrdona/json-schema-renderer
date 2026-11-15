import { inject } from '@angular/core';
import { JsonSchema, JsonSchemaRendererError, JsonSchemaType } from '../../models';
import { SchemaUtils } from '../schema-utils/schema-utils';

const PropertyPathSeparator = '.';
const ObjectParseMessage = 'Unable to parse value as object.';
const ArrayParseMessage = 'Unable to parse value as array.';
const ArrayItemsMessage = 'Array schema items must be a single schema.';
const InvalidPropertyIdMessage = (propertyId: string): string =>
  `Property id "${propertyId}" is invalid.`;

export abstract class ReadonlyDataProcessingService {
  private readonly schemaUtils = inject(SchemaUtils);

  private values: Record<string, unknown> = {};

  protected abstract handleParseError(propertyPath: string, error: unknown): void;

  getValue(propertyId: string): unknown {
    if (!this.schemaUtils.isValidPropertyId(propertyId)) {
      throw new JsonSchemaRendererError(InvalidPropertyIdMessage(propertyId));
    }
    const value = this.readPath(propertyId);
    return value === undefined ? undefined : structuredClone(value);
  }

  hasProperty(propertyId: string): boolean {
    if (!this.schemaUtils.isValidPropertyId(propertyId)) {
      throw new JsonSchemaRendererError(InvalidPropertyIdMessage(propertyId));
    }

    let current: unknown = this.values;
    for (const segment of propertyId.split(PropertyPathSeparator)) {
      if (!this.isPlainObject(current) || !Object.prototype.hasOwnProperty.call(current, segment)) {
        return false;
      }

      current = current[segment];
    }

    return true;
  }

  protected parseData(rootSchema: JsonSchema, data: Record<string, unknown>): void {
    const resolved = this.schemaUtils.resolveSchema(rootSchema, rootSchema);
    if (this.schemaUtils.getPropertyType(resolved) !== JsonSchemaType.Object) {
      throw new JsonSchemaRendererError(ObjectParseMessage);
    }

    this.values = this.parseObject(rootSchema, resolved, data, '');
  }

  protected isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  private parseObject(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    data: Record<string, unknown>,
    path: string,
  ): Record<string, unknown> {
    const result: Record<string, unknown> = {};

    for (const [key, propertySchema] of Object.entries(schema.properties ?? {})) {
      if (!Object.prototype.hasOwnProperty.call(data, key)) {
        continue;
      }

      const propertyPath = this.joinPath(path, key);
      try {
        result[key] = this.parseProperty(rootSchema, propertySchema, data[key], propertyPath);
      } catch (error) {
        this.handleParseError(propertyPath, error);
      }
    }

    return result;
  }

  private parseProperty(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
    path: string,
  ): unknown {
    const resolved = this.schemaUtils.resolveSchema(rootSchema, schema);

    if (value === null) {
      return this.schemaUtils.parseValue(rootSchema, resolved, null);
    }

    const type = this.schemaUtils.getPropertyType(resolved);
    if (type === JsonSchemaType.Object) {
      if (!this.isPlainObject(value)) {
        throw new JsonSchemaRendererError(ObjectParseMessage);
      }

      return this.parseObject(rootSchema, resolved, value, path);
    }

    if (type === JsonSchemaType.Array) {
      return this.parseArray(rootSchema, resolved, value, path);
    }

    return this.schemaUtils.parseValue(rootSchema, resolved, value);
  }

  private parseArray(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
    path: string,
  ): unknown[] {
    if (!Array.isArray(value)) {
      throw new JsonSchemaRendererError(ArrayParseMessage);
    }

    const itemSchema = this.resolveItemsSchema(rootSchema, schema);
    const result: unknown[] = [];

    value.forEach((entry, index) => {
      const entryPath = this.joinPath(path, String(index));
      try {
        result.push(this.parseProperty(rootSchema, itemSchema, entry, entryPath));
      } catch (error) {
        this.handleParseError(entryPath, error);
      }
    });

    return result;
  }

  private resolveItemsSchema(rootSchema: JsonSchema, schema: JsonSchema): JsonSchema {
    const items = schema.items;
    if (items === undefined || Array.isArray(items)) {
      throw new JsonSchemaRendererError(ArrayItemsMessage);
    }

    return this.schemaUtils.resolveSchema(rootSchema, items);
  }

  private readPath(propertyId: string): unknown {
    let current: unknown = this.values;
    for (const segment of propertyId.split(PropertyPathSeparator)) {
      if (!this.isPlainObject(current) || !Object.prototype.hasOwnProperty.call(current, segment)) {
        return undefined;
      }

      current = current[segment];
    }

    return current;
  }

  private joinPath(parent: string, key: string): string {
    return parent.length === 0 ? key : `${parent}${PropertyPathSeparator}${key}`;
  }
}
