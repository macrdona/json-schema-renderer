import {
  JsonSchema,
  JsonSchemaType,
  TranslatableType,
  type Translatable,
} from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../../errors';
import { requireTableColumns, type KitChoice, type TableColumnOption } from '../../shared';
import { ValidationFormat } from '../../validators/validation-format';
import {
  allowsNull,
  primaryType,
  resolveItemsSchema,
  resolveSchema,
} from '../../validators/validator-utils';
import { TextInputType } from '../text-input/text-input-type';

export const EditableTableColumnKind = {
  Text: 'text',
  Number: 'number',
  Checkbox: 'checkbox',
  Select: 'select',
} as const;

export type EditableTableColumnKind =
  (typeof EditableTableColumnKind)[keyof typeof EditableTableColumnKind];

export type EditableTableColumn = {
  propertyId: string;
  label: Translatable;
  kind: EditableTableColumnKind;
  inputType: TextInputType;
  step: string | null;
  choices: readonly KitChoice[];
  required: boolean;
  emptyValue: unknown;
};

const EmptyString = '';
const ControlSelector = 'editable-table';
const IntegerStep = '1';
const AnyStep = 'any';
const CompatibleItemSchemaTypes = [JsonSchemaType.Object] as const;
const SupportedColumnTypes = new Set<JsonSchemaType>([
  JsonSchemaType.String,
  JsonSchemaType.Number,
  JsonSchemaType.Integer,
  JsonSchemaType.Boolean,
]);
const IncompatibleItemsSchemaTypeMessage = (controlId: string, type: string | null): string =>
  `Control "${controlId}" array items have schema type "${type ?? 'unknown'}" which is incompatible with [${CompatibleItemSchemaTypes.join(', ')}].`;
const UnsupportedColumnMessage = (propertyId: string, type: string): string =>
  `${ControlSelector} column "${propertyId}" has unsupported type "${type}". Only string, number, integer, and boolean columns are supported.`;
const SelectRequiresStringMessage = (propertyId: string): string =>
  `${ControlSelector} column "${propertyId}" defines choices but is not a string property.`;
const SelectRequiresChoicesMessage = (propertyId: string): string =>
  `${ControlSelector} column "${propertyId}" is a select column but has no choices or string enum values.`;

export function assertEditableTableItemsSchema(
  schema: JsonSchema,
  rootSchema: JsonSchema,
  controlId: string,
): void {
  const items = resolveItemsSchema(schema, rootSchema);
  const itemType = items === null ? null : primaryType(items);
  if (
    items === null ||
    itemType === null ||
    !(CompatibleItemSchemaTypes as readonly JsonSchemaType[]).includes(itemType)
  ) {
    throw new JsonSchemaRendererKitError(IncompatibleItemsSchemaTypeMessage(controlId, itemType));
  }

  for (const [propertyId, propertySchema] of Object.entries(items.properties ?? {})) {
    const resolved = resolveSchema(propertySchema, rootSchema);
    const propertyType = resolved === null ? null : primaryType(resolved);
    if (propertyType === null || !SupportedColumnTypes.has(propertyType)) {
      throw new JsonSchemaRendererKitError(
        UnsupportedColumnMessage(
          propertyId,
          propertyType === null ? String(propertySchema.type) : propertyType,
        ),
      );
    }
  }
}

export function resolveEditableTableColumns(
  schema: JsonSchema,
  rootSchema: JsonSchema,
  columnDefinitions: readonly TableColumnOption[],
): readonly EditableTableColumn[] {
  const requiredProperties = resolveRequiredItemProperties(schema, rootSchema);
  return requireTableColumns(schema, rootSchema, columnDefinitions, ControlSelector).map(
    (column) => {
      const definition = columnDefinitions.find((entry) => entry.propertyId === column.propertyId);
      return toColumn(
        column.propertyId,
        column.schema,
        column.label,
        definition?.choices,
        requiredProperties.has(column.propertyId),
      );
    },
  );
}

export function createEmptyRow(columns: readonly EditableTableColumn[]): Record<string, unknown> {
  return Object.fromEntries(columns.map((column) => [column.propertyId, column.emptyValue]));
}

function resolveRequiredItemProperties(
  schema: JsonSchema,
  rootSchema: JsonSchema,
): ReadonlySet<string> {
  const items = resolveItemsSchema(schema, rootSchema);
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
  if (type === null || !SupportedColumnTypes.has(type)) {
    throw new JsonSchemaRendererKitError(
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
  };
}

function resolveSelectChoices(
  propertyId: string,
  schema: JsonSchema,
  type: JsonSchemaType,
  choices: readonly KitChoice[] | undefined,
): readonly KitChoice[] | undefined {
  if (choices !== undefined) {
    if (type !== JsonSchemaType.String) {
      throw new JsonSchemaRendererKitError(SelectRequiresStringMessage(propertyId));
    }

    if (choices.length === 0) {
      throw new JsonSchemaRendererKitError(SelectRequiresChoicesMessage(propertyId));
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
