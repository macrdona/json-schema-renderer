import { JsonSchema, JsonSchemaType, type Translatable } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../errors';
import { primaryType, resolveSchema } from '../validators/validator-utils';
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
const NonObjectSchemaMessage = (controlSelector: string): string =>
  `${controlSelector} requires an object schema.`;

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

export function requireCardFields(
  schema: JsonSchema,
  rootSchema: JsonSchema,
  fieldDefinitions: readonly CardFieldOption[],
  controlSelector: string,
): readonly CardField[] {
  const resolved = resolveSchema(schema, rootSchema);
  if (resolved === null || primaryType(resolved) !== JsonSchemaType.Object) {
    throw new JsonSchemaRendererKitError(NonObjectSchemaMessage(controlSelector));
  }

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
