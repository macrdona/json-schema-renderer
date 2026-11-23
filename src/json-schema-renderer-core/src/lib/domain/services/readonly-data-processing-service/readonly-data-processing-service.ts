import { inject } from '@angular/core';
import {
  InvalidPropertyIdError,
  JsonSchema,
  JsonSchemaParserError,
  JsonSchemaType,
} from '../../models';
import { SchemaUtils } from '../schema-utils/schema-utils';

const PropertyPathSeparator = '.';
const EmptyPropertyId = '';
const ObjectParseMessage = 'Unable to parse value as object.';
const ArrayParseMessage = 'Unable to parse value as array.';
const InvalidPropertyIdMessage = (propertyId: string): string =>
  `Property id "${propertyId}" is invalid.`;

/**
 * Base class for services that parse read-only data against a schema once, and expose the parsed values by property identifier.
 * Implementations decide how property parse errors are handled (e.g. rethrow or log) through {@link handleParseError}.
 */
export abstract class ReadonlyDataProcessingService {
  private readonly schemaUtils = inject(SchemaUtils);

  private values: Record<string, unknown> = {};

  /**
   * Handles an error thrown while parsing a property. Properties that fail to parse are omitted from the parsed values.
   *
   * @param propertyPath - the property path of the property that failed to parse
   * @param error - the error thrown while parsing the property
   */
  protected abstract handleParseError(propertyPath: string, error: unknown): void;

  /**
   * Gets a copy of the value of a property in the parsed data. Modifying the returned value does not affect the parsed data.
   *
   * @param propertyId - the property identifier, without array index segments
   * @returns a copy of the property value, or undefined if the parsed data does not contain the property
   * @see hasProperty
   * @throws {InvalidPropertyIdError} when the property identifier is not a valid property identifier
   */
  getValue(propertyId: string): unknown {
    if (!this.schemaUtils.isValidPropertyId(propertyId)) {
      throw new InvalidPropertyIdError(InvalidPropertyIdMessage(propertyId), propertyId);
    }
    const value = this.readPath(propertyId);
    return value === undefined ? undefined : structuredClone(value);
  }

  /**
   * Checks whether the parsed data contains a value for the property, including null values.
   *
   * @param propertyId - the property identifier, without array index segments
   * @returns whether the parsed data contains the property
   * @see getValue
   * @throws {InvalidPropertyIdError} when the property identifier is not a valid property identifier
   */
  hasProperty(propertyId: string): boolean {
    if (!this.schemaUtils.isValidPropertyId(propertyId)) {
      throw new InvalidPropertyIdError(InvalidPropertyIdMessage(propertyId), propertyId);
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

  /**
   * Parses the data against the root schema and stores the result. Keys not declared in the schema are dropped, and properties
   * that fail to parse are passed to {@link handleParseError}.
   *
   * @param rootSchema - the root schema to parse the data against
   * @param data - the data to parse
   * @throws {JsonSchemaParserError} when the root schema is not of type object
   * @throws {JsonSchemaTypeError} when the root schema has a missing or invalid type
   * @throws {JsonSchemaRefResolutionError} when a $ref in the root schema cannot be resolved or is circular
   */
  protected parseData(rootSchema: JsonSchema, data: Record<string, unknown>): void {
    const resolved = this.schemaUtils.resolveSchema(rootSchema, rootSchema);
    if (this.schemaUtils.getPropertyType(resolved) !== JsonSchemaType.Object) {
      throw new JsonSchemaParserError(ObjectParseMessage, EmptyPropertyId, JsonSchemaType.Object);
    }

    this.values = this.parseObject(rootSchema, resolved, data, EmptyPropertyId);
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
    const resolved = this.schemaUtils.resolveSchema(rootSchema, schema, path);

    if (value === null) {
      return this.schemaUtils.parseValue(rootSchema, resolved, null, path);
    }

    const type = this.schemaUtils.getPropertyType(resolved, path);
    if (type === JsonSchemaType.Object) {
      if (!this.isPlainObject(value)) {
        throw new JsonSchemaParserError(ObjectParseMessage, path, JsonSchemaType.Object);
      }

      return this.parseObject(rootSchema, resolved, value, path);
    }

    if (type === JsonSchemaType.Array) {
      return this.parseArray(rootSchema, resolved, value, path);
    }

    return this.schemaUtils.parseValue(rootSchema, resolved, value, path);
  }

  private parseArray(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
    path: string,
  ): unknown[] {
    if (!Array.isArray(value)) {
      throw new JsonSchemaParserError(ArrayParseMessage, path, JsonSchemaType.Array);
    }

    const itemSchema = this.schemaUtils.resolveItemsSchema(rootSchema, schema, path);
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
