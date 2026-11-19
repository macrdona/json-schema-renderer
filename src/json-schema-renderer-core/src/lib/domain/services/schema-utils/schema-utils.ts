import { Injectable } from '@angular/core';
import { JsonSchema, JsonSchemaRendererError, JsonSchemaType } from '../../models';

const TRUE_STRING = 'true';
const FALSE_STRING = 'false';
const DEFINITIONS_SEGMENT = 'definitions';
const LOCAL_REF_PREFIX = '#/';
const PropertyPathSeparator = '.';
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

  resolveRef(schema: JsonSchema, ref: string): JsonSchema {
    if (!ref.startsWith(LOCAL_REF_PREFIX)) {
      throw new JsonSchemaRendererError(UnsupportedRefMessage(ref));
    }

    const segments = ref.slice(LOCAL_REF_PREFIX.length).split('/');
    if (segments.length === 0 || segments.length % 2 !== 0) {
      throw new JsonSchemaRendererError(UnresolvedRefMessage(ref));
    }

    let current = schema;
    for (let index = 0; index < segments.length; index += 2) {
      const keyword = segments[index];
      const definitionName = this.decodePointerSegment(segments[index + 1]!);

      if (keyword !== DEFINITIONS_SEGMENT || definitionName.length === 0) {
        throw new JsonSchemaRendererError(UnresolvedRefMessage(ref));
      }

      const definition: JsonSchema | undefined = current.definitions?.[definitionName];
      if (definition === undefined) {
        throw new JsonSchemaRendererError(UnresolvedRefMessage(ref));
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
        throw new JsonSchemaRendererError(CircularRefMessage(current.$ref));
      }

      visitedRefs.add(current.$ref);
      current = this.resolveRef(rootSchema, current.$ref);
    }

    return current;
  }

  getPropertyType(schema: JsonSchema): JsonSchemaType {
    const type = schema.type;

    if (type === undefined) {
      throw new JsonSchemaRendererError(MissingPropertyTypeMessage);
    }

    if (Array.isArray(type)) {
      const nonNullTypes = type.filter((entry) => entry !== JsonSchemaType.Null);
      if (nonNullTypes.length !== 1) {
        throw new JsonSchemaRendererError(SingleNonNullTypeMessage);
      }

      return nonNullTypes[0]!;
    }

    if (type === JsonSchemaType.Null) {
      throw new JsonSchemaRendererError(NullPropertyTypeMessage);
    }

    return type;
  }

  stripIndexSegments(propertyId: string): string {
    return propertyId
      .split(PropertyPathSeparator)
      .filter((segment) => !this.isIndexSegment(segment))
      .join(PropertyPathSeparator);
  }

  resolveItemsSchema(rootSchema: JsonSchema, schema: JsonSchema): JsonSchema {
    const items = schema.items;
    if (items === undefined || Array.isArray(items)) {
      throw new JsonSchemaRendererError(ArrayItemsSchemaMessage);
    }

    return this.resolveSchema(rootSchema, items);
  }

  resolvePropertySchema(rootSchema: JsonSchema, propertyId: string): JsonSchema {
    const segments = this.stripIndexSegments(propertyId).split(PropertyPathSeparator);
    let current = rootSchema;

    for (const segment of segments) {
      if (segment.length === 0) {
        throw new JsonSchemaRendererError(MissingPropertySchemaMessage(propertyId));
      }

      current = this.resolveSchema(rootSchema, current);
      if (this.getPropertyType(current) === JsonSchemaType.Array) {
        current = this.resolveItemsSchema(rootSchema, current);
      }

      const properties = current.properties;
      if (properties === undefined || properties[segment] === undefined) {
        throw new JsonSchemaRendererError(MissingPropertySchemaMessage(propertyId));
      }

      current = properties[segment]!;
    }

    return this.resolveSchema(rootSchema, current);
  }

  resolveParentPropertySchema(rootSchema: JsonSchema, propertyId: string): JsonSchema {
    const segments = this.stripIndexSegments(propertyId).split(PropertyPathSeparator);
    if (segments.length === 0 || segments[0]!.length === 0) {
      throw new JsonSchemaRendererError(MissingPropertySchemaMessage(propertyId));
    }

    const parentPropertyId = segments.slice(0, -1).join(PropertyPathSeparator);
    const parent =
      parentPropertyId.length === 0
        ? this.resolveSchema(rootSchema, rootSchema)
        : this.resolvePropertySchema(rootSchema, parentPropertyId);

    if (this.getPropertyType(parent) === JsonSchemaType.Array) {
      return this.resolveItemsSchema(rootSchema, parent);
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

  parseValue(rootSchema: JsonSchema, schema: JsonSchema, value: unknown): unknown {
    return this.parseResolvedValue(rootSchema, schema, value);
  }

  private parseResolvedValue(rootSchema: JsonSchema, schema: JsonSchema, value: unknown): unknown {
    const resolved = this.resolveSchema(rootSchema, schema);

    if (value === null) {
      if (this.isNullable(resolved)) {
        return null;
      }

      throw new JsonSchemaRendererError(NullParseMessage);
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
        throw new JsonSchemaRendererError(UnsupportedPropertyTypeMessage(String(type)));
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

    throw new JsonSchemaRendererError(StringParseMessage);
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

    throw new JsonSchemaRendererError(NumberParseMessage);
  }

  private parseInteger(value: unknown): number {
    const parsed = this.parseNumber(value);
    if (!Number.isInteger(parsed)) {
      throw new JsonSchemaRendererError(IntegerParseMessage);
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

    throw new JsonSchemaRendererError(BooleanParseMessage);
  }

  private parseArray(rootSchema: JsonSchema, schema: JsonSchema, value: unknown): unknown[] {
    if (!Array.isArray(value)) {
      throw new JsonSchemaRendererError(ArrayParseMessage);
    }

    const items = schema.items;
    if (items === undefined || Array.isArray(items)) {
      throw new JsonSchemaRendererError(ArrayItemsMessage);
    }

    const resolvedItems = this.resolveSchema(rootSchema, items);
    const itemType = this.getPropertyType(resolvedItems);
    if (itemType === JsonSchemaType.Object || itemType === JsonSchemaType.Jsonb) {
      throw new JsonSchemaRendererError(PrimitiveArrayItemsMessage);
    }

    return value.map((entry) => this.parseResolvedValue(rootSchema, resolvedItems, entry));
  }

  private parseObject(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
  ): Record<string, unknown> {
    if (!this.isPlainObject(value)) {
      throw new JsonSchemaRendererError(ObjectParseMessage);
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
      throw new JsonSchemaRendererError(JsonbParseMessage);
    }

    return value;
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
