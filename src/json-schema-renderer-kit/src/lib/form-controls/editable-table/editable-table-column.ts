import { JsonSchema, JsonSchemaType, type Translatable } from '@macrdona/json-schema-renderer-core';
import { requireTableColumns, type TableColumnDefinition } from '../../shared';
import { TextInputType } from '../text-input/text-input-type';

export type EditableTableColumn = {
  propertyId: string;
  label: Translatable;
  inputType: TextInputType;
  emptyValue: unknown;
};

const EmptyString = '';
const ControlSelector = 'editable-table';

export function resolveEditableTableColumns(
  schema: JsonSchema,
  columnDefinitions: readonly TableColumnDefinition[],
): readonly EditableTableColumn[] {
  return requireTableColumns(schema, columnDefinitions, ControlSelector).map((column) =>
    toColumn(column.propertyId, column.schema, column.label),
  );
}

export function createEmptyRow(columns: readonly EditableTableColumn[]): Record<string, unknown> {
  return Object.fromEntries(columns.map((column) => [column.propertyId, column.emptyValue]));
}

function toColumn(
  propertyId: string,
  schema: JsonSchema,
  label: Translatable,
): EditableTableColumn {
  const inputType = resolveInputType(schema);
  return {
    propertyId,
    label,
    inputType,
    emptyValue: resolveEmptyValue(schema, inputType),
  };
}

function resolveInputType(schema: JsonSchema): TextInputType {
  const type = schema.type;
  if (type === JsonSchemaType.Integer || type === JsonSchemaType.Number) {
    return TextInputType.Number;
  }

  if (type === JsonSchemaType.String && schema.format === 'email') {
    return TextInputType.Email;
  }

  if (type === JsonSchemaType.String && schema.format === 'uri') {
    return TextInputType.Url;
  }

  return TextInputType.Text;
}

function resolveEmptyValue(schema: JsonSchema, inputType: TextInputType): unknown {
  if (schema.default !== undefined) {
    return schema.default;
  }

  if (inputType === TextInputType.Number) {
    return null;
  }

  if (schema.type === JsonSchemaType.Boolean) {
    return false;
  }

  return EmptyString;
}
