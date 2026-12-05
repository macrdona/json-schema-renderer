import {
  JsonSchemaType,
  TranslatableType,
  type JsonSchema,
  type Translatable,
  type TranslationKey,
  type TranslationObject,
} from '@macrdona/json-schema-renderer-core';
import {
  ChoiceOptionSchema,
  JsonSchemaRendererKitError,
  TranslatableOptionSchema,
  type ElementOptions,
  type KitChoice,
} from '@macrdona/json-schema-renderer-kit';
import { FieldCardSpan, type FieldCardSpan as FieldCardSpanValue } from './card-fields';

const MIN_TRANSLATION_LENGTH = 1;
const TypeProperty = 'type';
const TranslationProperty = 'translation';
const ValueProperty = 'value';
const LabelProperty = 'label';
const PropertyIdProperty = 'propertyId';
const ChoicesProperty = 'choices';
const MonospaceProperty = 'monospace';
const MultilineProperty = 'multiline';
const SpanProperty = 'span';
const CardFieldSpans: readonly FieldCardSpanValue[] = Object.values(FieldCardSpan);

export const TableColumnOptionSchema: JsonSchema = {
  type: JsonSchemaType.Object,
  required: ['propertyId', 'label'],
  properties: {
    propertyId: {
      type: JsonSchemaType.String,
      minLength: MIN_TRANSLATION_LENGTH,
    },
    choices: {
      type: JsonSchemaType.Array,
      minItems: MIN_TRANSLATION_LENGTH,
      items: ChoiceOptionSchema,
    },
    label: TranslatableOptionSchema,
  },
};

export const CardFieldOptionSchema: JsonSchema = {
  type: JsonSchemaType.Object,
  required: ['propertyId', 'label'],
  properties: {
    propertyId: {
      type: JsonSchemaType.String,
      minLength: MIN_TRANSLATION_LENGTH,
    },
    monospace: {
      type: JsonSchemaType.Boolean,
    },
    multiline: {
      type: JsonSchemaType.Boolean,
    },
    span: {
      type: JsonSchemaType.String,
      enum: [...CardFieldSpans],
    },
    label: TranslatableOptionSchema,
  },
};

export type TableColumnOption = {
  propertyId: string;
  label: Translatable;
  choices?: readonly KitChoice[];
};

export type CardFieldOption = {
  propertyId: string;
  label: Translatable;
  monospace?: boolean;
  multiline?: boolean;
  span?: FieldCardSpanValue;
};

export function readTableColumnOptions(
  options: ElementOptions,
  key: string,
): readonly TableColumnOption[] {
  const value = options?.[key];
  if (!Array.isArray(value) || value.length === 0) {
    return [];
  }

  const columns: TableColumnOption[] = [];
  for (const entry of value) {
    const column = readTableColumnOption(entry);
    if (column === undefined) {
      throw new JsonSchemaRendererKitError(invalidTableColumnMessage(entry));
    }

    columns.push(column);
  }

  return columns;
}

export function readCardFieldOptions(
  options: ElementOptions,
  key: string,
): readonly CardFieldOption[] {
  const value = options?.[key];
  if (!Array.isArray(value) || value.length === 0) {
    return [];
  }

  const fields: CardFieldOption[] = [];
  for (const entry of value) {
    const field = readCardFieldOption(entry);
    if (field === undefined) {
      throw new JsonSchemaRendererKitError(invalidCardFieldMessage(entry));
    }

    fields.push(field);
  }

  return fields;
}

function invalidTableColumnMessage(value: unknown): string {
  if (typeof value !== 'object' || value === null) {
    return 'Invalid table column definition: expected an object with propertyId and label.';
  }

  const record = value as Record<string, unknown>;
  const propertyId = record[PropertyIdProperty];
  if (typeof propertyId === 'string' && propertyId.length > 0) {
    return `Invalid table column definition for "${propertyId}": label must be a Translatable.`;
  }

  return 'Invalid table column definition: propertyId must be a non-empty string and label must be a Translatable.';
}

function invalidCardFieldMessage(value: unknown): string {
  if (typeof value !== 'object' || value === null) {
    return 'Invalid card field definition: expected an object with propertyId and label.';
  }

  const record = value as Record<string, unknown>;
  const propertyId = record[PropertyIdProperty];
  if (typeof propertyId === 'string' && propertyId.length > 0) {
    return `Invalid card field definition for "${propertyId}": label must be a Translatable.`;
  }

  return 'Invalid card field definition: propertyId must be a non-empty string and label must be a Translatable.';
}

function readTableColumnOption(value: unknown): TableColumnOption | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }

  const record = value as Record<string, unknown>;
  const propertyId = record[PropertyIdProperty];
  const label = record[LabelProperty];
  if (typeof propertyId !== 'string' || propertyId.length === 0 || !isTranslatable(label)) {
    return undefined;
  }

  const choicesValue = record[ChoicesProperty];
  if (choicesValue === undefined) {
    return { propertyId, label };
  }

  if (!Array.isArray(choicesValue) || choicesValue.length === 0) {
    return undefined;
  }

  const choices: KitChoice[] = [];
  for (const entry of choicesValue) {
    const choice = readChoice(entry);
    if (choice === undefined) {
      return undefined;
    }

    choices.push(choice);
  }

  return { propertyId, label, choices };
}

function readCardFieldOption(value: unknown): CardFieldOption | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }

  const record = value as Record<string, unknown>;
  const propertyId = record[PropertyIdProperty];
  const label = record[LabelProperty];
  if (typeof propertyId !== 'string' || propertyId.length === 0 || !isTranslatable(label)) {
    return undefined;
  }

  const monospace = record[MonospaceProperty];
  if (monospace !== undefined && typeof monospace !== 'boolean') {
    return undefined;
  }

  const multiline = record[MultilineProperty];
  if (multiline !== undefined && typeof multiline !== 'boolean') {
    return undefined;
  }

  const span = record[SpanProperty];
  if (span !== undefined && !CardFieldSpans.some((allowed) => allowed === span)) {
    return undefined;
  }

  return {
    propertyId,
    label,
    ...(typeof monospace === 'boolean' ? { monospace } : {}),
    ...(typeof multiline === 'boolean' ? { multiline } : {}),
    ...(span !== undefined ? { span: span as FieldCardSpanValue } : {}),
  };
}

function readChoice(value: unknown): KitChoice | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }

  const record = value as Record<string, unknown>;
  const choiceValue = record[ValueProperty];
  const label = record[LabelProperty];
  if (typeof choiceValue !== 'string' || !isTranslatable(label)) {
    return undefined;
  }

  return { value: choiceValue, label };
}

function isTranslatable(value: unknown): value is Translatable {
  return isTranslationKey(value) || isTranslationObject(value);
}

function isTranslationKey(value: unknown): value is TranslationKey {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    record[TypeProperty] === TranslatableType.TranslationKey &&
    typeof record[TranslationProperty] === 'string'
  );
}

function isTranslationObject(value: unknown): value is TranslationObject {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  if (record[TypeProperty] !== TranslatableType.TranslationObject) {
    return false;
  }

  const translation = record[TranslationProperty];
  if (typeof translation !== 'object' || translation === null || Array.isArray(translation)) {
    return false;
  }

  return Object.values(translation as Record<string, unknown>).every(
    (entry) => typeof entry === 'string',
  );
}
