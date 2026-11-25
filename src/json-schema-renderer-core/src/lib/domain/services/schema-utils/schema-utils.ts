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
const RecursiveRefMessage = (ref: string): string => `Recursive $ref is not supported: ${ref}`;
const RecursiveSchemaMessage = 'Recursive schema definition is not supported.';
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
const ArrayItemsSchemaMessage = 'Array schema items must be a single schema.';
const PrimitiveArrayItemsMessage = 'Array items type must be primitive.';
const MissingPropertySchemaMessage = (propertyId: string): string =>
  `Unable to find property schema for "${propertyId}".`;
const ObjectPropertySchemaMessage = 'Property schema must have type "object" to have properties.';
const ObjectParseMessage = 'Unable to parse value as object.';
const JsonbParseMessage = 'Unable to parse value as jsonb.';

/**
 * This service standardizes how the library traverses JSON schemas and parses values according to their schema types. It provides an implementation both the library and consumers
 * can agree on when interpreting schemas and parsing values.
 */
@Injectable({ providedIn: 'root' })
export class SchemaUtils {
  // #region Schema traversal

  /**
   * Resolves a local $ref by traversing the schema's definitions. It expects the reference to use the #/definitions/ prefix.
   * Nested definitions are supported (e.g. #/definitions/address/definitions/street).
   *
   * @param schema - the root schema as provided in the form or view definition
   * @param ref - the local $ref to resolve
   * @param propertyId - the property identifier of the property schema that started the reference resolution
   * @returns the schema referenced by the $ref
   * @see resolveSchema
   * @throws {JsonSchemaRefResolutionError} when the $ref is not a local definition reference, is malformed, or points to a definition that does not exist
   */
  private resolveRef(schema: JsonSchema, ref: string, propertyId = EmptyPropertyId): JsonSchema {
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

  /**
   * Resolves all $ref references in a property schema, including chained references.
   * It throws an error if a circular reference is detected. A schema without a $ref is returned as is.
   * Intended for {@link dereferenceSchema}; callers working from a cached data schema should not need this.
   *
   * @param rootSchema - the root schema as provided in the form or view definition
   * @param schema - a property schema that may contain a $ref to resolve
   * @param propertyId - the property identifier of the property schema
   * @returns the schema with all $ref references resolved
   * @see dereferenceSchema
   * @throws {JsonSchemaRefResolutionError} when a circular $ref is detected, or a $ref in the chain cannot be resolved
   */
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

  /**
   * Returns the property type, excluding null from union types (e.g. ["string", "null"] returns "string").
   * It throws an error if the type is missing, null, or contains multiple non-null types.
   *
   * @param schema - the property schema
   * @param propertyId - the property identifier of the property schema
   * @returns the non-null property type
   * @throws {JsonSchemaTypeError} when the type is missing, is null, or does not resolve to a single non-null type
   */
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

  /**
   * Removes array index segments from a property identifier (e.g. "items.0.name" returns "items.name").
   *
   * @param propertyId - the property identifier
   * @returns the property identifier without array index segments
   */
  stripIndexSegments(propertyId: string): string {
    return propertyId
      .split(PropertyPathSeparator)
      .filter((segment) => !this.isIndexSegment(segment))
      .join(PropertyPathSeparator);
  }

  /**
   * Returns the items schema of an array property. Tuple items schemas are not supported.
   * The provided schema is expected to already have $ref references resolved.
   *
   * @param schema - the array property schema
   * @param propertyId - the property identifier of the array schema
   * @returns the items schema
   * @throws {JsonSchemaPropertyError} when the items schema is missing or is an array of schemas
   */
  getItemsSchema(schema: JsonSchema, propertyId = EmptyPropertyId): JsonSchema {
    const items = schema.items;
    if (items === undefined || Array.isArray(items)) {
      throw new JsonSchemaPropertyError(ArrayItemsSchemaMessage, propertyId);
    }

    return items;
  }

  /**
   * Resolves the schema of a property identified by its property path. The provided root schema is expected to already
   * have $ref references resolved. It throws an error if the property identifier is invalid or a property schema is missing.
   *
   * Array index segments in the property path are ignored when traversing array items (see {@link stripIndexSegments}).
   * When a segment traverses a schema of type 'array', its items schema is used. The schema that properties are
   * looked up on must be of type 'object', otherwise an error is thrown.
   * For example, "items.0.name" resolves to the "name" property of the array items schema.
   *
   * @param rootSchema - the dereferenced root schema
   * @param propertyId - the property identifier of the property schema
   * @returns the schema definition of the last segment in the property path
   * @see resolveParentPropertySchema
   * @throws {InvalidPropertyIdError} when the property identifier contains an empty segment, or a segment does not match a property in the schema
   * @throws {JsonSchemaTypeError} when a schema along the property path has a missing or invalid type, or is not of type object when looking up a nested property
   * @throws {JsonSchemaPropertyError} when an array schema along the property path does not declare a single items schema
   */
  resolvePropertySchema(rootSchema: JsonSchema, propertyId: string): JsonSchema {
    const segments = this.stripIndexSegments(propertyId).split(PropertyPathSeparator);
    let current = rootSchema;

    for (const segment of segments) {
      if (segment.length === 0) {
        throw new InvalidPropertyIdError(MissingPropertySchemaMessage(propertyId), propertyId);
      }

      let type = this.getPropertyType(current, propertyId);
      if (type === JsonSchemaType.Array) {
        current = this.getItemsSchema(current, propertyId);
        type = this.getPropertyType(current, propertyId);
      }

      if (type !== JsonSchemaType.Object) {
        throw new JsonSchemaTypeError(ObjectPropertySchemaMessage, propertyId, type);
      }

      const properties = current.properties;
      if (properties === undefined || properties[segment] === undefined) {
        throw new InvalidPropertyIdError(MissingPropertySchemaMessage(propertyId), propertyId);
      }

      current = properties[segment]!;
    }

    return current;
  }

  /**
   * Resolves the schema of the parent property identified by its property path. The provided root schema is expected
   * to already have $ref references resolved. Array index segments in the property path are ignored when traversing
   * array items. When the parent is an array, its items schema is returned. When the property is at the root level,
   * the root schema is returned. For example, "items.0.name" resolves to the items schema of the "items" array.
   *
   * @param rootSchema - the dereferenced root schema
   * @param propertyId - the property identifier of the property schema
   * @returns the parent property schema
   * @see resolvePropertySchema
   * @throws {InvalidPropertyIdError} when the property identifier contains an empty segment, or a parent segment does not match a property in the schema
   * @throws {JsonSchemaTypeError} when a schema along the property path has a missing or invalid type
   * @throws {JsonSchemaPropertyError} when an array schema along the property path does not declare a single items schema
   */
  resolveParentPropertySchema(rootSchema: JsonSchema, propertyId: string): JsonSchema {
    const segments = this.stripIndexSegments(propertyId).split(PropertyPathSeparator);
    if (segments.some((segment) => segment.length === 0)) {
      throw new InvalidPropertyIdError(MissingPropertySchemaMessage(propertyId), propertyId);
    }

    const parentPropertyId = segments.slice(0, -1).join(PropertyPathSeparator);
    const parent =
      parentPropertyId.length === 0
        ? rootSchema
        : this.resolvePropertySchema(rootSchema, parentPropertyId);

    if (this.getPropertyType(parent, parentPropertyId) === JsonSchemaType.Array) {
      return this.getItemsSchema(parent, parentPropertyId);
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

  // #region Schema dereference

  /**
   * Replaces every $ref in the schema tree with the referenced schema, including chained references, using {@link resolveSchema}.
   * Nested schema keywords are walked so the result does not require further $ref resolution. The result is an acyclic tree:
   * non-recursive reused definitions are shared by identity, and recursive definitions throw. The provided schema is mutated
   * in place. Keywords that were absent on a node remain absent.
   *
   * @param schema - the root schema to dereference
   * @returns the same schema instance with all $ref references inlined
   * @see resolveSchema
   * @throws {JsonSchemaRefResolutionError} when a $ref cannot be resolved, is circular, or refers to a schema currently
   * being dereferenced. The error propertyId is the data-schema property path of the $ref (for example `address.city`).
   */
  dereferenceSchema(schema: JsonSchema): JsonSchema {
    return this.dereferenceNestedSchema(
      schema,
      schema,
      EmptyPropertyId,
      new WeakSet<object>(),
      new WeakSet<object>(),
    );
  }

  private dereferenceNestedSchema(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    propertyId: string,
    inProgress: WeakSet<object>,
    completed: WeakSet<object>,
  ): JsonSchema {
    const resolved =
      schema.$ref === undefined ? schema : this.resolveSchema(rootSchema, schema, propertyId);
    if (completed.has(resolved)) {
      return resolved;
    }

    if (inProgress.has(resolved)) {
      const ref = schema.$ref;
      if (ref === undefined) {
        throw new JsonSchemaRefResolutionError(RecursiveSchemaMessage, propertyId, '');
      }

      throw new JsonSchemaRefResolutionError(RecursiveRefMessage(ref), propertyId, ref);
    }

    inProgress.add(resolved);
    this.dereferenceNestedKeywords(rootSchema, resolved, propertyId, inProgress, completed);
    inProgress.delete(resolved);
    completed.add(resolved);
    return resolved;
  }

  private dereferenceNestedKeywords(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    propertyId: string,
    inProgress: WeakSet<object>,
    completed: WeakSet<object>,
  ): void {
    this.dereferencePropertyMap(rootSchema, schema.properties, propertyId, inProgress, completed);
    this.dereferenceSchemaMap(rootSchema, schema.definitions, propertyId, inProgress, completed);
    this.dereferenceSchemaMap(
      rootSchema,
      schema.patternProperties,
      propertyId,
      inProgress,
      completed,
    );
    this.dereferenceDependencies(
      rootSchema,
      schema.dependencies,
      propertyId,
      inProgress,
      completed,
    );
    this.dereferenceSchemaArray(rootSchema, schema.allOf, propertyId, inProgress, completed);
    this.dereferenceSchemaArray(rootSchema, schema.anyOf, propertyId, inProgress, completed);
    this.dereferenceSchemaArray(rootSchema, schema.oneOf, propertyId, inProgress, completed);

    if (schema.items !== undefined) {
      schema.items = this.dereferenceItems(
        rootSchema,
        schema.items,
        propertyId,
        inProgress,
        completed,
      );
    }
    if (schema.additionalProperties !== undefined) {
      schema.additionalProperties = this.dereferenceSchemaOrBoolean(
        rootSchema,
        schema.additionalProperties,
        propertyId,
        inProgress,
        completed,
      );
    }
    if (schema.additionalItems !== undefined) {
      schema.additionalItems = this.dereferenceSchemaOrBoolean(
        rootSchema,
        schema.additionalItems,
        propertyId,
        inProgress,
        completed,
      );
    }
    if (schema.not !== undefined) {
      schema.not = this.dereferenceNestedSchema(
        rootSchema,
        schema.not,
        propertyId,
        inProgress,
        completed,
      );
    }
    if (schema.if !== undefined) {
      schema.if = this.dereferenceNestedSchema(
        rootSchema,
        schema.if,
        propertyId,
        inProgress,
        completed,
      );
    }
    if (schema.then !== undefined) {
      schema.then = this.dereferenceNestedSchema(
        rootSchema,
        schema.then,
        propertyId,
        inProgress,
        completed,
      );
    }
    if (schema.else !== undefined) {
      schema.else = this.dereferenceNestedSchema(
        rootSchema,
        schema.else,
        propertyId,
        inProgress,
        completed,
      );
    }
    if (schema.contains !== undefined) {
      schema.contains = this.dereferenceNestedSchema(
        rootSchema,
        schema.contains,
        propertyId,
        inProgress,
        completed,
      );
    }
    if (schema.propertyNames !== undefined) {
      schema.propertyNames = this.dereferenceNestedSchema(
        rootSchema,
        schema.propertyNames,
        propertyId,
        inProgress,
        completed,
      );
    }
  }

  private dereferencePropertyMap(
    rootSchema: JsonSchema,
    schemas: Record<string, JsonSchema> | undefined,
    propertyId: string,
    inProgress: WeakSet<object>,
    completed: WeakSet<object>,
  ): void {
    if (schemas === undefined) {
      return;
    }

    for (const [key, nested] of Object.entries(schemas)) {
      schemas[key] = this.dereferenceNestedSchema(
        rootSchema,
        nested,
        this.joinPropertyId(propertyId, key),
        inProgress,
        completed,
      );
    }
  }

  private dereferenceSchemaMap(
    rootSchema: JsonSchema,
    schemas: Record<string, JsonSchema> | undefined,
    propertyId: string,
    inProgress: WeakSet<object>,
    completed: WeakSet<object>,
  ): void {
    if (schemas === undefined) {
      return;
    }

    for (const [key, nested] of Object.entries(schemas)) {
      schemas[key] = this.dereferenceNestedSchema(
        rootSchema,
        nested,
        propertyId,
        inProgress,
        completed,
      );
    }
  }

  private dereferenceSchemaArray(
    rootSchema: JsonSchema,
    schemas: readonly JsonSchema[] | undefined,
    propertyId: string,
    inProgress: WeakSet<object>,
    completed: WeakSet<object>,
  ): void {
    if (schemas === undefined) {
      return;
    }

    const mutable = schemas as JsonSchema[];
    for (let index = 0; index < mutable.length; index++) {
      mutable[index] = this.dereferenceNestedSchema(
        rootSchema,
        mutable[index]!,
        propertyId,
        inProgress,
        completed,
      );
    }
  }

  private dereferenceDependencies(
    rootSchema: JsonSchema,
    dependencies: Record<string, JsonSchema | readonly string[]> | undefined,
    propertyId: string,
    inProgress: WeakSet<object>,
    completed: WeakSet<object>,
  ): void {
    if (dependencies === undefined) {
      return;
    }

    for (const [key, nested] of Object.entries(dependencies)) {
      if (this.isDependencySchema(nested)) {
        dependencies[key] = this.dereferenceNestedSchema(
          rootSchema,
          nested,
          propertyId,
          inProgress,
          completed,
        );
      }
    }
  }

  private dereferenceItems(
    rootSchema: JsonSchema,
    items: JsonSchema | JsonSchema[],
    propertyId: string,
    inProgress: WeakSet<object>,
    completed: WeakSet<object>,
  ): JsonSchema | JsonSchema[] {
    if (Array.isArray(items)) {
      this.dereferenceSchemaArray(rootSchema, items, propertyId, inProgress, completed);
      return items;
    }

    return this.dereferenceNestedSchema(rootSchema, items, propertyId, inProgress, completed);
  }

  private dereferenceSchemaOrBoolean(
    rootSchema: JsonSchema,
    schema: boolean | JsonSchema,
    propertyId: string,
    inProgress: WeakSet<object>,
    completed: WeakSet<object>,
  ): boolean | JsonSchema {
    if (typeof schema === 'boolean') {
      return schema;
    }

    return this.dereferenceNestedSchema(rootSchema, schema, propertyId, inProgress, completed);
  }

  private isDependencySchema(value: JsonSchema | readonly string[]): value is JsonSchema {
    return !Array.isArray(value);
  }

  // #endregion

  // #region Value parsing

  /**
   * Parses a value according to its schema definition. The provided schema is expected to already have $ref references
   * resolved. Values are coerced where it is safe to do so (e.g. "42" to 42 for numbers, "true" to true for booleans,
   * and numbers or booleans to strings). Arrays are parsed element by element and must contain primitive items. Objects
   * are parsed key by key, and keys not declared in the schema are dropped.
   *
   * @param schema - the dereferenced property schema to parse the value against
   * @param value - the value to parse
   * @param propertyId - the property identifier of the property schema
   * @returns the parsed value
   * @throws {JsonSchemaParserError} when the value cannot be parsed as the schema type, null is given for a non-nullable schema, or the schema type is not supported
   * @throws {JsonSchemaTypeError} when the schema type is missing or invalid, or an array schema has object or jsonb items
   * @throws {JsonSchemaPropertyError} when an array schema does not declare a single items schema
   */
  parseValue(schema: JsonSchema, value: unknown, propertyId = EmptyPropertyId): unknown {
    if (value === null) {
      if (this.isNullable(schema)) {
        return null;
      }

      throw new JsonSchemaParserError(NullParseMessage, propertyId, schema.type);
    }

    const type = this.getPropertyType(schema, propertyId);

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
        return this.parseArray(schema, value, propertyId);
      case JsonSchemaType.Object:
        return this.parseObject(schema, value, propertyId);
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

  /**
   * Parses every element in the array value according to the provided schema.
   *
   * @param schema - the array property schema to parse the value against
   * @param value - the value to parse
   * @param propertyId - the property identifier of the property schema
   * @returns the parsed array
   */
  private parseArray(schema: JsonSchema, value: unknown, propertyId: string): unknown[] {
    if (!Array.isArray(value)) {
      throw new JsonSchemaParserError(ArrayParseMessage, propertyId, JsonSchemaType.Array);
    }

    const items = this.getItemsSchema(schema, propertyId);
    const itemType = this.getPropertyType(items, propertyId);
    if (itemType === JsonSchemaType.Object || itemType === JsonSchemaType.Jsonb) {
      throw new JsonSchemaTypeError(PrimitiveArrayItemsMessage, propertyId, itemType);
    }

    return value.map((entry, index) =>
      this.parseValue(items, entry, this.joinPropertyId(propertyId, String(index))),
    );
  }

  /**
   * Parses every key of the object value according to the provided schema.
   *
   * @param schema - the object property schema to parse the value against
   * @param value - the value to parse
   * @param propertyId - the property identifier of the property schema
   * @returns the parsed object
   */
  private parseObject(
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
        result[key] = this.parseValue(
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

  /**
   * Checks whether a property identifier is a valid property path without index segments (e.g. "address.street").
   *
   * @param propertyId - the property identifier
   * @returns whether the property identifier is valid
   * @see isValidIndexedPropertyId
   */
  isValidPropertyId(propertyId: string): boolean {
    return PropertyIdPattern.test(propertyId);
  }

  /**
   * Checks whether a property identifier is a valid property path that may contain index segments (e.g. "items.0.name").
   *
   * @param propertyId - the property identifier
   * @returns whether the indexed property identifier is valid
   * @see isValidPropertyId
   */
  isValidIndexedPropertyId(propertyId: string): boolean {
    return IndexedPropertyIdPattern.test(propertyId);
  }

  // #endregion
}
