import { JsonSchema, JsonSchemaType, type Translatable } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../errors';
import { isPrimitiveType, primaryType, resolveSchema } from '../validators/validator-utils';
import type { CardFieldOption } from './option-readers';

export const FieldCardSpan = {
  Two: '2',
  All: 'all',
} as const;

export type FieldCardSpan = (typeof FieldCardSpan)[keyof typeof FieldCardSpan];

export type CardField = {
  propertyId: string;
  label: Translatable;
  monospace: boolean;
  multiline: boolean;
  span: FieldCardSpan | null;
  schema: JsonSchema;
};

const EmptySchemaFieldsMessage =
  'requires at least one field defined on the object properties in the schema.';
const EmptyOptionFieldsMessage = 'requires at least one field defined in the UI schema options.';
const UnknownFieldMessage = (controlSelector: string, propertyId: string): string =>
  `${controlSelector} field "${propertyId}" is not defined on the object properties in the schema.`;
const UnresolvedFieldMessage = (controlSelector: string, propertyId: string): string =>
  `${controlSelector} field "${propertyId}" could not be resolved from the data schema.`;
const UnsupportedFieldMessage = (
  controlSelector: string,
  propertyId: string,
  type: string,
): string =>
  `${controlSelector} field "${propertyId}" has unsupported type "${type}". Only string, number, integer, and boolean fields are supported.`;

export function resolveObjectProperties(
  schema: JsonSchema,
  rootSchema: JsonSchema,
): Readonly<Record<string, JsonSchema>> | undefined {
  const resolved = resolveSchema(schema, rootSchema);
  if (resolved === null) {
    return undefined;
  }

  if (primaryType(resolved) !== JsonSchemaType.Object || resolved.properties === undefined) {
    return undefined;
  }

  return resolved.properties;
}

export function assertCardFieldsSchema(
  schema: JsonSchema,
  rootSchema: JsonSchema,
  controlSelector: string,
  propertyIds: readonly string[],
): void {
  const properties = resolveObjectProperties(schema, rootSchema) ?? {};
  for (const propertyId of propertyIds) {
    const propertySchema = properties[propertyId];
    if (propertySchema === undefined) {
      continue;
    }

    const resolved = resolveSchema(propertySchema, rootSchema);
    const propertyType = resolved === null ? null : primaryType(resolved);
    if (propertyType === null || !isPrimitiveType(propertyType)) {
      throw new JsonSchemaRendererKitError(
        UnsupportedFieldMessage(
          controlSelector,
          propertyId,
          propertyType === null ? String(propertySchema.type) : propertyType,
        ),
      );
    }
  }
}

export function requireCardFields(
  schema: JsonSchema,
  rootSchema: JsonSchema,
  fieldDefinitions: readonly CardFieldOption[],
  controlSelector: string,
): readonly CardField[] {
  const properties = resolveObjectProperties(schema, rootSchema);
  if (properties === undefined || Object.keys(properties).length === 0) {
    throw new JsonSchemaRendererKitError(`${controlSelector} ${EmptySchemaFieldsMessage}`);
  }

  if (fieldDefinitions.length === 0) {
    throw new JsonSchemaRendererKitError(`${controlSelector} ${EmptyOptionFieldsMessage}`);
  }

  return fieldDefinitions.map((definition) => {
    const propertySchema = properties[definition.propertyId];
    if (propertySchema === undefined) {
      throw new JsonSchemaRendererKitError(
        UnknownFieldMessage(controlSelector, definition.propertyId),
      );
    }

    const fieldSchema = resolveSchema(propertySchema, rootSchema);
    if (fieldSchema === null) {
      throw new JsonSchemaRendererKitError(
        UnresolvedFieldMessage(controlSelector, definition.propertyId),
      );
    }

    return {
      propertyId: definition.propertyId,
      label: definition.label,
      monospace: definition.monospace === true,
      multiline: definition.multiline === true,
      span: definition.span ?? null,
      schema: fieldSchema,
    };
  });
}
