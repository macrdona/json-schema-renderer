import {
  CustomValidationError,
  CustomValidatorArgs,
  CustomValidatorFn,
  CustomValidatorToken,
  JsonSchema,
  JsonSchemaType,
  SchemaUtils,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { LanguageCode } from './language-code';

const schemaUtils = new SchemaUtils();
const PropertyPathSeparator = '.';
const IndexSegmentPattern = /^\d+$/;

export type ValidatorTranslation = Readonly<Partial<Record<LanguageCode, string>>>;

export function propertyKey(propertyId: string): string {
  const separatorIndex = propertyId.lastIndexOf(PropertyPathSeparator);
  return separatorIndex === -1 ? propertyId : propertyId.slice(separatorIndex + 1);
}

export function resolveParentPropertySchema(
  rootSchema: JsonSchema,
  propertyId: string,
): JsonSchema | null {
  if (propertyId.length === 0) {
    return null;
  }

  const segments = propertyId.split(PropertyPathSeparator);
  const parent = walkPropertySchema(rootSchema, segments.slice(0, -1));
  if (parent === null) {
    return null;
  }

  if (primaryType(parent) !== JsonSchemaType.Array) {
    return parent;
  }

  return resolveItemsSchema(parent, rootSchema);
}

function walkPropertySchema(
  rootSchema: JsonSchema,
  segments: readonly string[],
): JsonSchema | null {
  let current = rootSchema;

  for (const segment of segments) {
    try {
      current = schemaUtils.resolveSchema(rootSchema, current);
    } catch {
      return null;
    }

    if (IndexSegmentPattern.test(segment)) {
      if (primaryType(current) !== JsonSchemaType.Array) {
        return null;
      }

      const items = resolveItemsSchema(current, rootSchema);
      if (items === null) {
        return null;
      }

      current = items;
      continue;
    }

    const properties = current.properties;
    if (properties === undefined || properties[segment] === undefined) {
      return null;
    }

    current = properties[segment]!;
  }

  try {
    return schemaUtils.resolveSchema(rootSchema, current);
  } catch {
    return null;
  }
}

export function isRequiredProperty(rootSchema: JsonSchema, propertyId: string): boolean {
  const parentPropertySchema = resolveParentPropertySchema(rootSchema, propertyId);
  if (parentPropertySchema === null) {
    return false;
  }

  return (parentPropertySchema.required ?? []).includes(propertyKey(propertyId));
}

export function schemaTypes(schema: JsonSchema): readonly JsonSchemaType[] {
  const type = schema.type;
  if (type === undefined) {
    return [];
  }

  return Array.isArray(type) ? type : [type];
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

export function isPrimitiveType(type: JsonSchemaType): boolean {
  return (
    type === JsonSchemaType.String ||
    type === JsonSchemaType.Number ||
    type === JsonSchemaType.Integer ||
    type === JsonSchemaType.Boolean
  );
}

export function isSingleItemsArraySchema(schema: JsonSchema): boolean {
  if (primaryType(schema) !== JsonSchemaType.Array) {
    return false;
  }

  const items = schema.items;
  return items !== undefined && !Array.isArray(items);
}

export function isPrimitiveArraySchema(schema: JsonSchema, rootSchema: JsonSchema): boolean {
  if (!isSingleItemsArraySchema(schema)) {
    return false;
  }

  const items = schema.items;
  if (items === undefined || Array.isArray(items)) {
    return false;
  }

  try {
    const resolvedItems = schemaUtils.resolveSchema(rootSchema, items);
    const itemType = schemaUtils.getPropertyType(resolvedItems);
    return isPrimitiveType(itemType);
  } catch {
    return false;
  }
}

export function resolveItemsSchema(schema: JsonSchema, rootSchema: JsonSchema): JsonSchema | null {
  const items = schema.items;
  if (items === undefined || Array.isArray(items)) {
    return null;
  }

  try {
    return schemaUtils.resolveSchema(rootSchema, items);
  } catch {
    return null;
  }
}

export function asCustomValidatorToken(
  validatorName: string,
  func: (args: CustomValidatorArgs) => CustomValidatorFn,
): CustomValidatorToken {
  return { validatorName, func };
}

export function createError(
  type: string,
  translation: ValidatorTranslation,
  params?: Readonly<Record<string, string | number | boolean>>,
): CustomValidationError {
  const resolve = (text: string): string =>
    params === undefined
      ? text
      : Object.entries(params).reduce((result, [key, value]) => {
          return result.replaceAll(`{{${key}}}`, String(value));
        }, text);

  const resolvedTranslation: Record<string, string> = {};
  for (const languageCode of Object.values(LanguageCode)) {
    const text = translation[languageCode];
    if (text !== undefined) {
      resolvedTranslation[languageCode] = resolve(text);
    }
  }

  return new CustomValidationError(type, {
    type: TranslatableType.TranslationObject,
    translation: resolvedTranslation,
  });
}

export function valuesEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) {
    return true;
  }

  if (typeof left !== typeof right) {
    return false;
  }

  if (Array.isArray(left) && Array.isArray(right)) {
    if (left.length !== right.length) {
      return false;
    }

    return left.every((entry, index) => valuesEqual(entry, right[index]));
  }

  if (
    left !== null &&
    right !== null &&
    typeof left === 'object' &&
    typeof right === 'object' &&
    !Array.isArray(left) &&
    !Array.isArray(right)
  ) {
    const leftRecord = left as Record<string, unknown>;
    const rightRecord = right as Record<string, unknown>;
    const leftKeys = Object.keys(leftRecord);
    const rightKeys = Object.keys(rightRecord);
    if (leftKeys.length !== rightKeys.length) {
      return false;
    }

    return leftKeys.every((key) => valuesEqual(leftRecord[key], rightRecord[key]));
  }

  return false;
}
