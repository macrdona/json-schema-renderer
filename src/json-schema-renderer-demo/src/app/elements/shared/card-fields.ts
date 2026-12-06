import { JsonSchema, JsonSchemaType, type Translatable } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererDemoError } from '../../errors/json-schema-renderer-demo-error';
import { isPrimitiveType, primaryType } from './schema-values';
import type { CardFieldOption } from './element-options';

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
const UnsupportedFieldMessage = (
  controlSelector: string,
  propertyId: string,
  type: string,
): string =>
  `${controlSelector} field "${propertyId}" has unsupported type "${type}". Only string, number, integer, and boolean fields are supported.`;

/**
 * Returns the object properties of a card schema, or undefined when the schema is not an object with properties.
 *
 * @param schema - the dereferenced object property schema
 * @returns the schema properties, or undefined when the primary type is not object or properties are missing
 */
export function resolveObjectProperties(
  schema: JsonSchema,
): Readonly<Record<string, JsonSchema>> | undefined {
  if (primaryType(schema) !== JsonSchemaType.Object || schema.properties === undefined) {
    return undefined;
  }

  return schema.properties;
}

/**
 * Throws when a listed card field has a non-primitive schema type.
 *
 * @param schema - the dereferenced object property schema
 * @param controlSelector - the control selector used in error messages
 * @param propertyIds - the field property identifiers to validate
 * @throws {JsonSchemaRendererDemoError} when a listed field exists but is not a primitive type
 */
export function assertCardFieldsSchema(
  schema: JsonSchema,
  controlSelector: string,
  propertyIds: readonly string[],
): void {
  const properties = resolveObjectProperties(schema) ?? {};
  for (const propertyId of propertyIds) {
    const propertySchema = properties[propertyId];
    if (propertySchema === undefined) {
      continue;
    }

    const propertyType = primaryType(propertySchema);
    if (propertyType === null || !isPrimitiveType(propertyType)) {
      throw new JsonSchemaRendererDemoError(
        UnsupportedFieldMessage(
          controlSelector,
          propertyId,
          propertyType === null ? String(propertySchema.type) : propertyType,
        ),
      );
    }
  }
}

/**
 * Maps UI field definitions onto the object properties of a card schema.
 *
 * @param schema - the dereferenced object property schema
 * @param fieldDefinitions - the field definitions from the UI schema options
 * @param controlSelector - the control selector used in error messages
 * @returns the resolved card fields
 * @throws {JsonSchemaRendererDemoError} when the schema has no properties, no fields are defined, or a field is missing
 */
export function requireCardFields(
  schema: JsonSchema,
  fieldDefinitions: readonly CardFieldOption[],
  controlSelector: string,
): readonly CardField[] {
  const properties = resolveObjectProperties(schema);
  if (properties === undefined || Object.keys(properties).length === 0) {
    throw new JsonSchemaRendererDemoError(`${controlSelector} ${EmptySchemaFieldsMessage}`);
  }

  if (fieldDefinitions.length === 0) {
    throw new JsonSchemaRendererDemoError(`${controlSelector} ${EmptyOptionFieldsMessage}`);
  }

  return fieldDefinitions.map((definition) => {
    const propertySchema = properties[definition.propertyId];
    if (propertySchema === undefined) {
      throw new JsonSchemaRendererDemoError(
        UnknownFieldMessage(controlSelector, definition.propertyId),
      );
    }

    return {
      propertyId: definition.propertyId,
      label: definition.label,
      monospace: definition.monospace === true,
      multiline: definition.multiline === true,
      span: definition.span ?? null,
      schema: propertySchema,
    };
  });
}
