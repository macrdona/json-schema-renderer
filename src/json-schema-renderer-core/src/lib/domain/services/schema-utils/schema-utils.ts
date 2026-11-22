import { Injectable } from '@angular/core';
import {
  InvalidPropertyIdError,
  JsonSchema,
  JsonSchemaParserError,
  JsonSchemaPropertyError,
  JsonSchemaRefResolutionError,
  JsonSchemaType,
  JsonSchemaTypeError,
} from '../../models';

const TRUE_STRING = 'true';
const FALSE_STRING = 'false';
const DEFINITIONS_SEGMENT = 'definitions';
const LOCAL_REF_PREFIX = '#/';
const PropertyPathSeparator = '.';
const EmptyPropertyId = '';
const IndexSegmentPattern = /^\d+$/;
const PropertyIdPattern = /^[A-Za-z][A-Za-z0-9_-]*(\.[A-Za-z][A-Za-z0-9_-]*)*$/;
const IndexedPropertyIdPattern = /^[A-Za-z][A-Za-z0-9_-]*(\.([A-Za-z][A-Za-z0-9_-]*|0|[1-9]\d*))*$/;
const UnsupportedRefMessage = (ref: string): string =>
  `Only local definition $ref lookups are supported: ${ref}`;
const UnresolvedRefMessage = (ref: string): string => `Unable to resolve $ref: ${ref}`;
const CircularRefMessage = (ref: string): string => `Circular $ref detected: ${ref}`;
const UnsupportedPropertyTypeMessage = (type: string): string =>
  `Unsupported property type: ${type}`;
const MissingPropertyTypeMessage = 'Property schema is missing a type.';
const SingleNonNullTypeMessage = 'Property type must resolve to a single non-null type.';
const NullPropertyTypeMessage = 'Property type cannot be null.';
const NullParseMessage = 'Unable to parse null for a non-nullable schema.';
const StringParseMessage = 'Unable to parse value as string.';
const NumberParseMessage = 'Unable to parse value as number.';
const IntegerParseMessage = 'Unable to parse value as integer.';
const BooleanParseMessage = 'Unable to parse value as boolean.';
const ArrayParseMessage = 'Unable to parse value as array.';
const ArrayItemsMessage = 'Array schema items must be a single primitive schema.';
const ArrayItemsSchemaMessage = 'Array schema items must be a single schema.';
const PrimitiveArrayItemsMessage = 'Array items type must be primitive.';
const MissingPropertySchemaMessage = (propertyId: string): string =>
  `Unable to find property schema for "${propertyId}".`;
const ObjectParseMessage = 'Unable to parse value as object.';
const JsonbParseMessage = 'Unable to parse value as jsonb.';

@Injectable({ providedIn: 'root' })
export class SchemaUtils {
  // #region Schema traversal

  resolveRef(schema: JsonSchema, ref: string, propertyId = EmptyPropertyId): JsonSchema {
    if (!ref.startsWith(LOCAL_REF_PREFIX)) {
      throw new JsonSchemaRefResolutionError(UnsupportedRefMessage(ref), propertyId, ref);
    }

    const segments = ref.slice(LOCAL_REF_PREFIX.length).split('/');
    if (segments.length === 0 || segments.length % 2 !== 0) {
      throw new JsonSchemaRefResolutionError(UnresolvedRefMessage(ref), propertyId, ref);
    }

    let current = schema;
    for (let index = 0; index < segments.length; index += 2) {
      const keyword = segments[index];
      const definitionName = this.decodePointerSegment(segments[index + 1]!);

      if (keyword !== DEFINITIONS_SEGMENT || definitionName.length === 0) {
        throw new JsonSchemaRefResolutionError(UnresolvedRefMessage(ref), propertyId, ref);
      }

      const definition: JsonSchema | undefined = current.definitions?.[definitionName];
      if (definition === undefined) {
        throw new JsonSchemaRefResolutionError(UnresolvedRefMessage(ref), propertyId, ref);
      }

      current = definition;
    }

    return current;
  }

  resolveSchema(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    propertyId = EmptyPropertyId,
  ): JsonSchema {
    let current = schema;
    const visitedRefs = new Set<string>();

    while (current.$ref !== undefined) {
      if (visitedRefs.has(current.$ref)) {
        throw new JsonSchemaRefResolutionError(
          CircularRefMessage(current.$ref),
          propertyId,
          current.$ref,
        );
      }

      visitedRefs.add(current.$ref);
      current = this.resolveRef(rootSchema, current.$ref, propertyId);
    }

    return current;
  }

  getPropertyType(schema: JsonSchema, propertyId = EmptyPropertyId): JsonSchemaType {
    const type = schema.type;

    if (type === undefined) {
      throw new JsonSchemaTypeError(MissingPropertyTypeMessage, propertyId, type);
    }

    if (Array.isArray(type)) {
      const nonNullTypes = type.filter((entry) => entry !== JsonSchemaType.Null);
      if (nonNullTypes.length !== 1) {
        throw new JsonSchemaTypeError(SingleNonNullTypeMessage, propertyId, type);
      }

      return nonNullTypes[0]!;
    }

    if (type === JsonSchemaType.Null) {
      throw new JsonSchemaTypeError(NullPropertyTypeMessage, propertyId, type);
    }

    return type;
  }

  stripIndexSegments(propertyId: string): string {
    return propertyId
      .split(PropertyPathSeparator)
      .filter((segment) => !this.isIndexSegment(segment))
      .join(PropertyPathSeparator);
  }

  resolveItemsSchema(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    propertyId = EmptyPropertyId,
  ): JsonSchema {
    const items = schema.items;
    if (items === undefined || Array.isArray(items)) {
      throw new JsonSchemaPropertyError(ArrayItemsSchemaMessage, propertyId);
    }

    return this.resolveSchema(rootSchema, items, propertyId);
  }

  resolvePropertySchema(rootSchema: JsonSchema, propertyId: string): JsonSchema {
    const segments = this.stripIndexSegments(propertyId).split(PropertyPathSeparator);
    let current = rootSchema;

    for (const segment of segments) {
      if (segment.length === 0) {
        throw new InvalidPropertyIdError(MissingPropertySchemaMessage(propertyId), propertyId);
      }

      current = this.resolveSchema(rootSchema, current, propertyId);
      if (this.getPropertyType(current, propertyId) === JsonSchemaType.Array) {
        current = this.resolveItemsSchema(rootSchema, current, propertyId);
      }

      const properties = current.properties;
      if (properties === undefined || properties[segment] === undefined) {
        throw new InvalidPropertyIdError(MissingPropertySchemaMessage(propertyId), propertyId);
      }

      current = properties[segment]!;
    }

    return this.resolveSchema(rootSchema, current, propertyId);
  }

  resolveParentPropertySchema(rootSchema: JsonSchema, propertyId: string): JsonSchema {
    const segments = this.stripIndexSegments(propertyId).split(PropertyPathSeparator);
    if (segments.some((segment) => segment.length === 0)) {
      throw new InvalidPropertyIdError(MissingPropertySchemaMessage(propertyId), propertyId);
    }

    const parentPropertyId = segments.slice(0, -1).join(PropertyPathSeparator);
    const parent =
      parentPropertyId.length === 0
        ? this.resolveSchema(rootSchema, rootSchema, parentPropertyId)
        : this.resolvePropertySchema(rootSchema, parentPropertyId);

    if (this.getPropertyType(parent, parentPropertyId) === JsonSchemaType.Array) {
      return this.resolveItemsSchema(rootSchema, parent, parentPropertyId);
    }

    return parent;
  }

  private isIndexSegment(segment: string): boolean {
    return IndexSegmentPattern.test(segment);
  }

  private decodePointerSegment(segment: string): string {
    return segment.replace(/~1/g, '/').replace(/~0/g, '~');
  }

  // #endregion

  // #region Value parsing

  parseValue(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
    propertyId = EmptyPropertyId,
  ): unknown {
    return this.parseResolvedValue(rootSchema, schema, value, propertyId);
  }

  private parseResolvedValue(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
    propertyId: string,
  ): unknown {
    const resolved = this.resolveSchema(rootSchema, schema, propertyId);

    if (value === null) {
      if (this.isNullable(resolved)) {
        return null;
      }

      throw new JsonSchemaParserError(NullParseMessage, propertyId, resolved.type);
    }

    const type = this.getPropertyType(resolved, propertyId);

    switch (type) {
      case JsonSchemaType.String:
        return this.parseString(value, propertyId);
      case JsonSchemaType.Number:
        return this.parseNumber(value, propertyId);
      case JsonSchemaType.Integer:
        return this.parseInteger(value, propertyId);
      case JsonSchemaType.Boolean:
        return this.parseBoolean(value, propertyId);
      case JsonSchemaType.Array:
        return this.parseArray(rootSchema, resolved, value, propertyId);
      case JsonSchemaType.Object:
        return this.parseObject(rootSchema, resolved, value, propertyId);
      case JsonSchemaType.Jsonb:
        return this.parseJsonb(value, propertyId);
      default:
        throw new JsonSchemaParserError(
          UnsupportedPropertyTypeMessage(String(type)),
          propertyId,
          type,
        );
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

  private parseString(value: unknown, propertyId: string): string {
    if (typeof value === 'string') {
      return value;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }

    throw new JsonSchemaParserError(StringParseMessage, propertyId, JsonSchemaType.String);
  }

  private parseNumber(value: unknown, propertyId: string): number {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === 'string' && value.trim().length > 0) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }

    throw new JsonSchemaParserError(NumberParseMessage, propertyId, JsonSchemaType.Number);
  }

  private parseInteger(value: unknown, propertyId: string): number {
    const parsed = this.parseNumber(value, propertyId);
    if (!Number.isInteger(parsed)) {
      throw new JsonSchemaParserError(IntegerParseMessage, propertyId, JsonSchemaType.Integer);
    }

    return parsed;
  }

  private parseBoolean(value: unknown, propertyId: string): boolean {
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

    throw new JsonSchemaParserError(BooleanParseMessage, propertyId, JsonSchemaType.Boolean);
  }

  private parseArray(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
    propertyId: string,
  ): unknown[] {
    if (!Array.isArray(value)) {
      throw new JsonSchemaParserError(ArrayParseMessage, propertyId, JsonSchemaType.Array);
    }

    const items = schema.items;
    if (items === undefined || Array.isArray(items)) {
      throw new JsonSchemaParserError(ArrayItemsMessage, propertyId, JsonSchemaType.Array);
    }

    const resolvedItems = this.resolveSchema(rootSchema, items, propertyId);
    const itemType = this.getPropertyType(resolvedItems, propertyId);
    if (itemType === JsonSchemaType.Object || itemType === JsonSchemaType.Jsonb) {
      throw new JsonSchemaParserError(PrimitiveArrayItemsMessage, propertyId, itemType);
    }

    return value.map((entry, index) =>
      this.parseResolvedValue(
        rootSchema,
        resolvedItems,
        entry,
        this.joinPropertyId(propertyId, String(index)),
      ),
    );
  }

  private parseObject(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
    propertyId: string,
  ): Record<string, unknown> {
    if (!this.isPlainObject(value)) {
      throw new JsonSchemaParserError(ObjectParseMessage, propertyId, JsonSchemaType.Object);
    }

    const properties = schema.properties ?? {};
    const result: Record<string, unknown> = {};

    for (const [key, propertySchema] of Object.entries(properties)) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        result[key] = this.parseResolvedValue(
          rootSchema,
          propertySchema,
          value[key],
          this.joinPropertyId(propertyId, key),
        );
      }
    }

    return result;
  }

  private parseJsonb(value: unknown, propertyId: string): Record<string, unknown> {
    if (!this.isPlainObject(value)) {
      throw new JsonSchemaParserError(JsonbParseMessage, propertyId, JsonSchemaType.Jsonb);
    }

    return value;
  }

  private joinPropertyId(prefix: string, segment: string): string {
    return prefix.length === 0 ? segment : `${prefix}${PropertyPathSeparator}${segment}`;
  }

  private isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  // #endregion

  // #region Input validation

  isValidPropertyId(propertyId: string): boolean {
    return PropertyIdPattern.test(propertyId);
  }

  isValidIndexedPropertyId(propertyId: string): boolean {
    return IndexedPropertyIdPattern.test(propertyId);
  }

  // #endregion
}
