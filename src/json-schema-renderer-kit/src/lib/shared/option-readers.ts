import {
  TranslatableType,
  type Translatable,
  type TranslationKey,
  type TranslationObject,
} from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../errors';
import { FieldCardSpan, type FieldCardSpan as FieldCardSpanValue } from './card-fields';

export type ElementOptions = Record<string, unknown> | undefined;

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

export function readString(options: ElementOptions, key: string, fallback: string): string {
  const value = options?.[key];
  return typeof value === 'string' ? value : fallback;
}

export function readOptionalString(options: ElementOptions, key: string): string | undefined {
  const value = options?.[key];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function readTranslatable(
  options: ElementOptions,
  key: string,
  fallback: string,
): Translatable {
  const value = options?.[key];
  return isTranslatable(value) ? value : toTranslationKey(fallback);
}

export function readOptionalTranslatable(
  options: ElementOptions,
  key: string,
): Translatable | undefined {
  const value = options?.[key];
  return isTranslatable(value) ? value : undefined;
}

function toTranslationKey(translation: string): TranslationKey {
  return { type: TranslatableType.TranslationKey, translation };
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

export function readInteger(options: ElementOptions, key: string, fallback: number): number {
  const value = options?.[key];
  return typeof value === 'number' && Number.isInteger(value) ? value : fallback;
}

export function readEnum<T extends string>(
  options: ElementOptions,
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const value = options?.[key];
  return allowed.find((candidate) => candidate === value) ?? fallback;
}

export function readStringArray(
  options: ElementOptions,
  key: string,
  fallback: readonly string[],
): readonly string[] {
  const value = options?.[key];
  if (Array.isArray(value) && value.every((item): item is string => typeof item === 'string')) {
    return value;
  }

  return fallback;
}

export function readTranslatableArray(
  options: ElementOptions,
  key: string,
  fallback: readonly Translatable[],
): readonly Translatable[] {
  const value = options?.[key];
  if (!Array.isArray(value)) {
    return fallback;
  }

  if (value.length === 0) {
    return [];
  }

  const items: Translatable[] = [];
  for (const entry of value) {
    if (!isTranslatable(entry)) {
      return fallback;
    }

    items.push(entry);
  }

  return items;
}

export type KitChoice = {
  value: string;
  label: Translatable;
};

export type TableColumnOption = {
  propertyId: string;
  label: Translatable;
  choices?: readonly KitChoice[];
};

export type CardFieldSpanOption = FieldCardSpanValue;

export type CardFieldOption = {
  propertyId: string;
  label: Translatable;
  monospace?: boolean;
  multiline?: boolean;
  span?: CardFieldSpanOption;
};

export function readChoiceArray(
  options: ElementOptions,
  key: string,
  fallback: readonly KitChoice[],
): readonly KitChoice[] {
  const value = options?.[key];
  if (!Array.isArray(value)) {
    return fallback;
  }

  if (value.length === 0) {
    return [];
  }

  const choices: KitChoice[] = [];
  for (const entry of value) {
    const choice = readChoice(entry);
    if (choice === undefined) {
      return fallback;
    }

    choices.push(choice);
  }

  return choices;
}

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
    ...(span !== undefined ? { span: span as CardFieldSpanOption } : {}),
  };
}
