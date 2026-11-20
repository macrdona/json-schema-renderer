import { JsonSchema, JsonSchemaType } from '@macrdona/json-schema-renderer-core';
import { TextInputType } from '../text-input/text-input-type';

export type EditableTableColumn = {
  propertyId: string;
  label: string;
  inputType: TextInputType;
  emptyValue: unknown;
};

const EmptyString = '';

export function resolveEditableTableColumns(schema: JsonSchema): readonly EditableTableColumn[] {
  const items = schema.items;
  if (items === undefined || Array.isArray(items) || items.properties === undefined) {
    return [];
  }

  return Object.entries(items.properties).map(([propertyId, propertySchema]) =>
    toColumn(propertyId, propertySchema),
  );
}

export function createEmptyRow(columns: readonly EditableTableColumn[]): Record<string, unknown> {
  return Object.fromEntries(columns.map((column) => [column.propertyId, column.emptyValue]));
}

function toColumn(propertyId: string, schema: JsonSchema): EditableTableColumn {
  const inputType = resolveInputType(schema);
  return {
    propertyId,
    label: typeof schema.title === 'string' && schema.title.length > 0 ? schema.title : propertyId,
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
