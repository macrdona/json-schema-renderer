import { Injectable } from '@angular/core';
import { JsonSchema, JsonSchemaRendererError, JsonSchemaType } from '../../models';

const TRUE_STRING = 'true';
const FALSE_STRING = 'false';
const DEFINITIONS_SEGMENT = 'definitions';
const LOCAL_REF_PREFIX = '#/';

@Injectable({ providedIn: 'root' })
export class SchemaUtils {
  resolveRef(schema: JsonSchema, ref: string): JsonSchema {
    if (!ref.startsWith(LOCAL_REF_PREFIX)) {
      throw new JsonSchemaRendererError(`Only local definition $ref lookups are supported: ${ref}`);
    }

    const segments = ref.slice(LOCAL_REF_PREFIX.length).split('/');
    if (segments.length === 0 || segments.length % 2 !== 0) {
      throw new JsonSchemaRendererError(`Unable to resolve $ref: ${ref}`);
    }

    let current = schema;
    for (let index = 0; index < segments.length; index += 2) {
      const keyword = segments[index];
      const definitionName = this.decodePointerSegment(segments[index + 1]!);

      if (keyword !== DEFINITIONS_SEGMENT || definitionName.length === 0) {
        throw new JsonSchemaRendererError(`Unable to resolve $ref: ${ref}`);
      }

      const definition: JsonSchema | undefined = current.definitions?.[definitionName];
      if (definition === undefined) {
        throw new JsonSchemaRendererError(`Unable to resolve $ref: ${ref}`);
      }

      current = definition;
    }

    return current;
  }

  resolveSchema(rootSchema: JsonSchema, schema: JsonSchema): JsonSchema {
    let current = schema;
    const visitedRefs = new Set<string>();

    while (current.$ref !== undefined) {
      if (visitedRefs.has(current.$ref)) {
        throw new JsonSchemaRendererError(`Circular $ref detected: ${current.$ref}`);
      }

      visitedRefs.add(current.$ref);
      current = this.resolveRef(rootSchema, current.$ref);
    }

    return current;
  }

  getPropertyType(schema: JsonSchema): JsonSchemaType {
    const type = schema.type;

    if (type === undefined) {
      throw new JsonSchemaRendererError('Property schema is missing a type.');
    }

    if (Array.isArray(type)) {
      const nonNullTypes = type.filter((entry) => entry !== JsonSchemaType.Null);
      if (nonNullTypes.length !== 1) {
        throw new JsonSchemaRendererError('Property type must resolve to a single non-null type.');
      }

      return nonNullTypes[0]!;
    }

    if (type === JsonSchemaType.Null) {
      throw new JsonSchemaRendererError('Property type cannot be null.');
    }

    return type;
  }

  parseValue(schema: JsonSchema, value: unknown): unknown {
    return this.parseResolvedValue(schema, schema, value);
  }

  private parseResolvedValue(rootSchema: JsonSchema, schema: JsonSchema, value: unknown): unknown {
    const resolved = this.resolveSchema(rootSchema, schema);

    if (value === null) {
      if (this.isNullable(resolved)) {
        return null;
      }

      throw new JsonSchemaRendererError('Unable to parse null for a non-nullable schema.');
    }

    const type = this.getPropertyType(resolved);

    switch (type) {
      case JsonSchemaType.String:
        return this.parseString(value);
      case JsonSchemaType.Number:
        return this.parseNumber(value);
      case JsonSchemaType.Integer:
        return this.parseInteger(value);
      case JsonSchemaType.Boolean:
        return this.parseBoolean(value);
      case JsonSchemaType.Array:
        return this.parseArray(rootSchema, resolved, value);
      case JsonSchemaType.Object:
        return this.parseObject(rootSchema, resolved, value);
      case JsonSchemaType.Jsonb:
        return this.parseJsonb(value);
      default:
        throw new JsonSchemaRendererError(`Unsupported property type: ${String(type)}`);
    }
  }

  private isNullable(schema: JsonSchema): boolean {
    const type = schema.type;
    if (type === undefined) {
      return false;
    }

    if (Array.isArray(type)) {
      return type.includes(JsonSchemaType.Null);
    }

    return type === JsonSchemaType.Null;
  }

  private parseString(value: unknown): string {
    if (typeof value === 'string') {
      return value;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }

    throw new JsonSchemaRendererError('Unable to parse value as string.');
  }

  private parseNumber(value: unknown): number {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === 'string' && value.trim().length > 0) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }

    throw new JsonSchemaRendererError('Unable to parse value as number.');
  }

  private parseInteger(value: unknown): number {
    const parsed = this.parseNumber(value);
    if (!Number.isInteger(parsed)) {
      throw new JsonSchemaRendererError('Unable to parse value as integer.');
    }

    return parsed;
  }

  private parseBoolean(value: unknown): boolean {
    if (typeof value === 'boolean') {
      return value;
    }

    if (typeof value === 'string') {
      const normalized = value.toLowerCase();
      if (normalized === TRUE_STRING) {
        return true;
      }

      if (normalized === FALSE_STRING) {
        return false;
      }
    }

    throw new JsonSchemaRendererError('Unable to parse value as boolean.');
  }

  private parseArray(rootSchema: JsonSchema, schema: JsonSchema, value: unknown): unknown[] {
    if (!Array.isArray(value)) {
      throw new JsonSchemaRendererError('Unable to parse value as array.');
    }

    const items = schema.items;
    if (items === undefined || Array.isArray(items)) {
      throw new JsonSchemaRendererError('Array schema items must be a single primitive schema.');
    }

    const resolvedItems = this.resolveSchema(rootSchema, items);
    const itemType = this.getPropertyType(resolvedItems);
    if (itemType === JsonSchemaType.Object || itemType === JsonSchemaType.Jsonb) {
      throw new JsonSchemaRendererError('Array items type must be primitive.');
    }

    return value.map((entry) => this.parseResolvedValue(rootSchema, resolvedItems, entry));
  }

  private parseObject(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
  ): Record<string, unknown> {
    if (!this.isPlainObject(value)) {
      throw new JsonSchemaRendererError('Unable to parse value as object.');
    }

    const properties = schema.properties ?? {};
    const result: Record<string, unknown> = {};

    for (const [key, propertySchema] of Object.entries(properties)) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        result[key] = this.parseResolvedValue(rootSchema, propertySchema, value[key]);
      }
    }

    return result;
  }

  private parseJsonb(value: unknown): Record<string, unknown> {
    if (!this.isPlainObject(value)) {
      throw new JsonSchemaRendererError('Unable to parse value as jsonb.');
    }

    return value;
  }

  private decodePointerSegment(segment: string): string {
    return segment.replace(/~1/g, '/').replace(/~0/g, '~');
  }

  private isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
