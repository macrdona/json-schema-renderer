import {
  JsonSchema,
  JsonSchemaType,
  TranslatableType,
  type Translatable,
} from '@macrdona/json-schema-renderer-core';
import { ValidationFormat, type KitChoice } from '@macrdona/json-schema-renderer-kit';
import { JsonSchemaRendererDemoError } from '../../../errors/json-schema-renderer-demo-error';
import { TableColumnAlign, requireTableColumns, type TableColumnOption } from '../../shared';
import {
  allowsNull,
  getItemsSchema,
  isPrimitiveType,
  primaryType,
} from '../../shared/schema-values';
import { TextInputType } from '../text-input/text-input-type';

export const EditableTableColumnKind = {
  Text: 'text',
  Number: 'number',
  Checkbox: 'checkbox',
  Select: 'select',
} as const;

export type EditableTableColumnKind =
  (typeof EditableTableColumnKind)[keyof typeof EditableTableColumnKind];

export const NumberColumnWidth = '9.5rem';
export const CheckboxColumnWidth = '4rem';

export type EditableTableColumn = {
  propertyId: string;
  label: Translatable;
  kind: EditableTableColumnKind;
  inputType: TextInputType;
  step: string | null;
  choices: readonly KitChoice[];
  required: boolean;
  emptyValue: unknown;
  align: TableColumnAlign;
  width: string | null;
};

const EmptyString = '';
const ControlSelector = 'editable-table';
const IntegerStep = '1';
const AnyStep = 'any';
const UnsupportedColumnMessage = (propertyId: string, type: string): string =>
  `${ControlSelector} column "${propertyId}" has unsupported type "${type}". Only string, number, integer, and boolean columns are supported.`;
const SelectRequiresStringMessage = (propertyId: string): string =>
  `${ControlSelector} column "${propertyId}" defines choices but is not a string property.`;
const SelectRequiresChoicesMessage = (propertyId: string): string =>
  `${ControlSelector} column "${propertyId}" is a select column but has no choices or string enum values.`;

/**
 * Maps UI column definitions onto editable table columns derived from the array item schema.
 *
 * @param schema - the dereferenced array property schema
 * @param columnDefinitions - the column definitions from the UI schema options
 * @returns the resolved editable table columns
 * @throws {JsonSchemaRendererDemoError} when a column is missing, is not a primitive type, or has invalid select choices
 */
export function resolveEditableTableColumns(
  schema: JsonSchema,
  columnDefinitions: readonly TableColumnOption[],
): readonly EditableTableColumn[] {
  const requiredProperties = resolveRequiredItemProperties(schema);
  return requireTableColumns(schema, columnDefinitions, ControlSelector).map((column) => {
    const definition = columnDefinitions.find((entry) => entry.propertyId === column.propertyId);
    return toColumn(
      column.propertyId,
      column.schema,
      column.label,
      definition?.choices,
      requiredProperties.has(column.propertyId),
    );
  });
}

export function createEmptyRow(columns: readonly EditableTableColumn[]): Record<string, unknown> {
  return Object.fromEntries(columns.map((column) => [column.propertyId, column.emptyValue]));
}

function resolveRequiredItemProperties(schema: JsonSchema): ReadonlySet<string> {
  const items = getItemsSchema(schema);
  if (items === null || !Array.isArray(items.required)) {
    return new Set();
  }

  return new Set(items.required.filter((entry): entry is string => typeof entry === 'string'));
}

function toColumn(
  propertyId: string,
  schema: JsonSchema,
  label: Translatable,
  choices: readonly KitChoice[] | undefined,
  required: boolean,
): EditableTableColumn {
  const type = primaryType(schema);
  if (type === null || !isPrimitiveType(type)) {
    throw new JsonSchemaRendererDemoError(
      UnsupportedColumnMessage(propertyId, type === null ? String(schema.type) : type),
    );
  }

  const selectChoices = resolveSelectChoices(propertyId, schema, type, choices);
  const kind =
    selectChoices !== undefined ? EditableTableColumnKind.Select : resolveColumnKind(type);
  const inputType = resolveInputType(schema, type);
  return {
    propertyId,
    label,
    kind,
    inputType,
    step: resolveStep(schema, type),
    choices: selectChoices ?? [],
    required,
    emptyValue: resolveEmptyValue(schema, kind),
    align: resolveColumnAlign(kind),
    width: resolveColumnWidth(kind),
  };
}

function resolveColumnAlign(kind: EditableTableColumnKind): TableColumnAlign {
  if (kind === EditableTableColumnKind.Number) {
    return TableColumnAlign.End;
  }

  if (kind === EditableTableColumnKind.Checkbox) {
    return TableColumnAlign.Center;
  }

  return TableColumnAlign.Start;
}

function resolveColumnWidth(kind: EditableTableColumnKind): string | null {
  if (kind === EditableTableColumnKind.Number) {
    return NumberColumnWidth;
  }

  if (kind === EditableTableColumnKind.Checkbox) {
    return CheckboxColumnWidth;
  }

  return null;
}

function resolveSelectChoices(
  propertyId: string,
  schema: JsonSchema,
  type: JsonSchemaType,
  choices: readonly KitChoice[] | undefined,
): readonly KitChoice[] | undefined {
  if (choices !== undefined) {
    if (type !== JsonSchemaType.String) {
      throw new JsonSchemaRendererDemoError(SelectRequiresStringMessage(propertyId));
    }

    if (choices.length === 0) {
      throw new JsonSchemaRendererDemoError(SelectRequiresChoicesMessage(propertyId));
    }

    return choices;
  }

  if (type !== JsonSchemaType.String || !Array.isArray(schema.enum) || schema.enum.length === 0) {
    return undefined;
  }

  const enumValues = allowsNull(schema)
    ? schema.enum.filter((entry) => entry !== null)
    : schema.enum;

  if (
    enumValues.length === 0 ||
    !enumValues.every((entry): entry is string => typeof entry === 'string')
  ) {
    return undefined;
  }

  return enumValues.map((value) => ({
    value,
    label: { type: TranslatableType.TranslationKey, translation: value },
  }));
}

function resolveColumnKind(type: JsonSchemaType): EditableTableColumnKind {
  if (type === JsonSchemaType.Boolean) {
    return EditableTableColumnKind.Checkbox;
  }

  if (type === JsonSchemaType.Integer || type === JsonSchemaType.Number) {
    return EditableTableColumnKind.Number;
  }

  return EditableTableColumnKind.Text;
}

function resolveInputType(schema: JsonSchema, type: JsonSchemaType): TextInputType {
  if (type === JsonSchemaType.Integer || type === JsonSchemaType.Number) {
    return TextInputType.Number;
  }

  if (type === JsonSchemaType.String && schema.format === ValidationFormat.Email) {
    return TextInputType.Email;
  }

  if (type === JsonSchemaType.String && schema.format === ValidationFormat.Url) {
    return TextInputType.Url;
  }

  return TextInputType.Text;
}

function resolveStep(schema: JsonSchema, type: JsonSchemaType): string | null {
  if (type === JsonSchemaType.Integer) {
    return IntegerStep;
  }

  if (type !== JsonSchemaType.Number) {
    return null;
  }

  const multipleOf = schema.multipleOf;
  if (typeof multipleOf === 'number' && Number.isFinite(multipleOf) && multipleOf > 0) {
    return String(multipleOf);
  }

  return AnyStep;
}

function resolveEmptyValue(schema: JsonSchema, kind: EditableTableColumnKind): unknown {
  if (schema.default !== undefined) {
    return schema.default;
  }

  if (kind === EditableTableColumnKind.Checkbox) {
    return false;
  }

  if (kind === EditableTableColumnKind.Number) {
    return allowsNull(schema) ? null : undefined;
  }

  return EmptyString;
}
