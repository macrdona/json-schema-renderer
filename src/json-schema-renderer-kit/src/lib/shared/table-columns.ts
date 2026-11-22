import { JsonSchema, type Translatable } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../errors';
import { resolveItemsSchema, resolveSchema } from '../validators/validator-utils';
import type { TableColumnOption } from './option-readers';

export type TableColumn = {
  propertyId: string;
  label: Translatable;
  schema: JsonSchema;
};

const EmptySchemaColumnsMessage =
  'requires at least one column defined on the array item properties in the schema.';
const EmptyOptionColumnsMessage = 'requires at least one column defined in the UI schema options.';
const UnknownColumnMessage = (controlSelector: string, propertyId: string): string =>
  `${controlSelector} column "${propertyId}" is not defined on the array item properties in the schema.`;
const UnresolvedColumnMessage = (controlSelector: string, propertyId: string): string =>
  `${controlSelector} column "${propertyId}" could not be resolved from the data schema.`;

export function resolveItemProperties(
  schema: JsonSchema,
  rootSchema: JsonSchema,
): Readonly<Record<string, JsonSchema>> | undefined {
  const items = resolveItemsSchema(schema, rootSchema);
  if (items === null || items.properties === undefined) {
    return undefined;
  }

  return items.properties;
}

export function requireTableColumns(
  schema: JsonSchema,
  rootSchema: JsonSchema,
  columnDefinitions: readonly TableColumnOption[],
  controlSelector: string,
): readonly TableColumn[] {
  const properties = resolveItemProperties(schema, rootSchema);
  if (properties === undefined || Object.keys(properties).length === 0) {
    throw new JsonSchemaRendererKitError(`${controlSelector} ${EmptySchemaColumnsMessage}`);
  }

  if (columnDefinitions.length === 0) {
    throw new JsonSchemaRendererKitError(`${controlSelector} ${EmptyOptionColumnsMessage}`);
  }

  return columnDefinitions.map((definition) => {
    const propertySchema = properties[definition.propertyId];
    if (propertySchema === undefined) {
      throw new JsonSchemaRendererKitError(
        UnknownColumnMessage(controlSelector, definition.propertyId),
      );
    }

    const resolved = resolveSchema(propertySchema, rootSchema);
    if (resolved === null) {
      throw new JsonSchemaRendererKitError(
        UnresolvedColumnMessage(controlSelector, definition.propertyId),
      );
    }

    return {
      propertyId: definition.propertyId,
      label: definition.label,
      schema: resolved,
    };
  });
}
