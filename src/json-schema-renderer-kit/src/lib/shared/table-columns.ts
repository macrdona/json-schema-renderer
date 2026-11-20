import {
  JsonSchema,
  JsonSchemaRendererError,
  type Translatable,
} from '@macrdona/json-schema-renderer-core';

export type TableColumnDefinition = {
  propertyId: string;
  label: Translatable;
};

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

export function resolveItemProperties(
  schema: JsonSchema,
): Readonly<Record<string, JsonSchema>> | undefined {
  const items = schema.items;
  if (items === undefined || Array.isArray(items) || items.properties === undefined) {
    return undefined;
  }

  return items.properties;
}

export function requireTableColumns(
  schema: JsonSchema,
  columnDefinitions: readonly TableColumnDefinition[],
  controlSelector: string,
): readonly TableColumn[] {
  const properties = resolveItemProperties(schema);
  if (properties === undefined || Object.keys(properties).length === 0) {
    throw new JsonSchemaRendererError(`${controlSelector} ${EmptySchemaColumnsMessage}`);
  }

  if (columnDefinitions.length === 0) {
    throw new JsonSchemaRendererError(`${controlSelector} ${EmptyOptionColumnsMessage}`);
  }

  return columnDefinitions.map((definition) => {
    const propertySchema = properties[definition.propertyId];
    if (propertySchema === undefined) {
      throw new JsonSchemaRendererError(
        UnknownColumnMessage(controlSelector, definition.propertyId),
      );
    }

    return {
      propertyId: definition.propertyId,
      label: definition.label,
      schema: propertySchema,
    };
  });
}
