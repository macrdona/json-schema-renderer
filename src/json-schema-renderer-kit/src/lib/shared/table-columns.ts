import { JsonSchema, JsonSchemaType, type Translatable } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../errors';
import { getItemsSchema, isPrimitiveType, primaryType } from '../validators/validator-utils';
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
const IncompatibleItemsSchemaTypeMessage = (controlId: string, type: string): string =>
  `Control "${controlId}" array items have schema type "${type}" which is incompatible with [${CompatibleItemSchemaTypes.join(', ')}].`;
const UnsupportedColumnMessage = (
  controlSelector: string,
  propertyId: string,
  type: string,
): string =>
  `${controlSelector} column "${propertyId}" has unsupported type "${type}". Only string, number, integer, and boolean columns are supported.`;
const MissingItemsTypeLabel = 'unknown';

/**
 * Returns the properties of an array item schema, or undefined when items or properties are missing.
 *
 * @param schema - the dereferenced array property schema
 * @returns the item properties, or undefined when items cannot be read or have no properties
 */
export function resolveItemProperties(
  schema: JsonSchema,
): Readonly<Record<string, JsonSchema>> | undefined {
  const items = getItemsSchema(schema);
  if (items === null || items.properties === undefined) {
    return undefined;
  }

  return items.properties;
}

/**
 * Throws when table items are not objects of primitive properties.
 *
 * @param schema - the dereferenced array property schema
 * @param controlId - the control identifier used in error messages
 * @param controlSelector - the control selector used in error messages
 * @param propertyIds - the column property identifiers to validate; defaults to every item property
 * @throws {JsonSchemaRendererKitError} when items are not objects, or a listed column is not a primitive type
 */
export function assertTableItemsSchema(
  schema: JsonSchema,
  controlId: string,
  controlSelector: string,
  propertyIds?: readonly string[],
): void {
  const items = getItemsSchema(schema);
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

    const propertyType = primaryType(propertySchema);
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

/**
 * Maps UI column definitions onto the array item properties of a table schema.
 *
 * @param schema - the dereferenced array property schema
 * @param columnDefinitions - the column definitions from the UI schema options
 * @param controlSelector - the control selector used in error messages
 * @returns the resolved table columns
 * @throws {JsonSchemaRendererKitError} when the schema has no item properties, no columns are defined, or a column is missing
 */
export function requireTableColumns(
  schema: JsonSchema,
  columnDefinitions: readonly TableColumnOption[],
  controlSelector: string,
): readonly TableColumn[] {
  const properties = resolveItemProperties(schema);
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

    const type = primaryType(propertySchema);
    return {
      propertyId: definition.propertyId,
      label: definition.label,
      schema: propertySchema,
      align:
        type === JsonSchemaType.Integer || type === JsonSchemaType.Number
          ? TableColumnAlign.End
          : TableColumnAlign.Start,
    };
  });
}
