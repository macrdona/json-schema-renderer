import { JsonSchema, JsonSchemaType, type Translatable } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../errors';
import {
  isPrimitiveType,
  primaryType,
  resolveItemsSchema,
  resolveSchema,
} from '../validators/validator-utils';
import type { TableColumnOption } from './option-readers';

export const TableColumnAlign = {
  Start: 'start',
  End: 'end',
  Center: 'center',
} as const;

export type TableColumnAlign = (typeof TableColumnAlign)[keyof typeof TableColumnAlign];

export type TableColumn = {
  propertyId: string;
  label: Translatable;
  schema: JsonSchema;
  align: TableColumnAlign;
};

const CompatibleItemSchemaTypes = [JsonSchemaType.Object] as const;
const EmptySchemaColumnsMessage =
  'requires at least one column defined on the array item properties in the schema.';
const EmptyOptionColumnsMessage = 'requires at least one column defined in the UI schema options.';
const UnknownColumnMessage = (controlSelector: string, propertyId: string): string =>
  `${controlSelector} column "${propertyId}" is not defined on the array item properties in the schema.`;
const UnresolvedColumnMessage = (controlSelector: string, propertyId: string): string =>
  `${controlSelector} column "${propertyId}" could not be resolved from the data schema.`;
const IncompatibleItemsSchemaTypeMessage = (controlId: string, type: string): string =>
  `Control "${controlId}" array items have schema type "${type}" which is incompatible with [${CompatibleItemSchemaTypes.join(', ')}].`;
const UnsupportedColumnMessage = (
  controlSelector: string,
  propertyId: string,
  type: string,
): string =>
  `${controlSelector} column "${propertyId}" has unsupported type "${type}". Only string, number, integer, and boolean columns are supported.`;
const MissingItemsTypeLabel = 'unknown';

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

export function assertTableItemsSchema(
  schema: JsonSchema,
  rootSchema: JsonSchema,
  controlId: string,
  controlSelector: string,
  propertyIds?: readonly string[],
): void {
  const items = resolveItemsSchema(schema, rootSchema);
  const itemType = items === null ? null : primaryType(items);
  if (
    items === null ||
    itemType === null ||
    !(CompatibleItemSchemaTypes as readonly JsonSchemaType[]).includes(itemType)
  ) {
    const typeLabel = itemType ?? (items === null ? MissingItemsTypeLabel : String(items.type));
    throw new JsonSchemaRendererKitError(IncompatibleItemsSchemaTypeMessage(controlId, typeLabel));
  }

  const properties = items.properties ?? {};
  const ids = propertyIds ?? Object.keys(properties);
  for (const propertyId of ids) {
    const propertySchema = properties[propertyId];
    if (propertySchema === undefined) {
      continue;
    }

    const resolved = resolveSchema(propertySchema, rootSchema);
    const propertyType = resolved === null ? null : primaryType(resolved);
    if (propertyType === null || !isPrimitiveType(propertyType)) {
      throw new JsonSchemaRendererKitError(
        UnsupportedColumnMessage(
          controlSelector,
          propertyId,
          propertyType === null ? String(propertySchema.type) : propertyType,
        ),
      );
    }
  }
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

    const type = primaryType(resolved);
    return {
      propertyId: definition.propertyId,
      label: definition.label,
      schema: resolved,
      align:
        type === JsonSchemaType.Integer || type === JsonSchemaType.Number
          ? TableColumnAlign.End
          : TableColumnAlign.Start,
    };
  });
}
