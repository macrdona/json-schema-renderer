import { JsonSchema, JsonSchemaType, SchemaUtils } from '@macrdona/json-schema-renderer-core';

const schemaUtils = new SchemaUtils();
const PropertyPathSeparator = '.';

function propertyKey(propertyId: string): string {
  const separatorIndex = propertyId.lastIndexOf(PropertyPathSeparator);
  return separatorIndex === -1 ? propertyId : propertyId.slice(separatorIndex + 1);
}

function resolveParentPropertySchema(
  rootSchema: JsonSchema,
  propertyId: string,
): JsonSchema | null {
  if (!schemaUtils.isValidIndexedPropertyId(propertyId)) {
    return null;
  }

  try {
    return schemaUtils.resolveParentPropertySchema(rootSchema, propertyId);
  } catch {
    return null;
  }
}

function schemaTypes(schema: JsonSchema): readonly JsonSchemaType[] {
  const type = schema.type;
  if (type === undefined) {
    return [];
  }

  return Array.isArray(type) ? type : [type];
}

export function isRequiredProperty(rootSchema: JsonSchema, propertyId: string): boolean {
  const parentPropertySchema = resolveParentPropertySchema(rootSchema, propertyId);
  if (parentPropertySchema === null) {
    return false;
  }

  return (parentPropertySchema.required ?? []).includes(
    propertyKey(schemaUtils.stripIndexSegments(propertyId)),
  );
}

export function allowsNull(schema: JsonSchema): boolean {
  return schemaTypes(schema).includes(JsonSchemaType.Null);
}

export function primaryType(schema: JsonSchema): JsonSchemaType | null {
  try {
    return schemaUtils.getPropertyType(schema);
  } catch {
    return null;
  }
}

export function isEmptyValue(value: unknown): boolean {
  return value === null || value === undefined || value === '';
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function formatDisplayValue(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}

export function isPrimitiveType(type: JsonSchemaType): boolean {
  return (
    type === JsonSchemaType.String ||
    type === JsonSchemaType.Number ||
    type === JsonSchemaType.Integer ||
    type === JsonSchemaType.Boolean
  );
}

export function getItemsSchema(schema: JsonSchema): JsonSchema | null {
  try {
    return schemaUtils.getItemsSchema(schema);
  } catch {
    return null;
  }
}
