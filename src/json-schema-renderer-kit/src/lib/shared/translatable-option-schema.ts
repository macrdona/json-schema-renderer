import { type JsonSchema } from '@macrdona/json-schema-renderer-core';

const MIN_TRANSLATION_LENGTH = 1;

export const TranslatableOptionSchema: JsonSchema = {
  oneOf: [
    {
      type: 'object',
      required: ['type', 'translation'],
      properties: {
        type: {
          type: 'string',
          enum: ['TranslationKey'],
        },
        translation: {
          type: 'string',
          minLength: MIN_TRANSLATION_LENGTH,
        },
      },
    },
    {
      type: 'object',
      required: ['type', 'translation'],
      properties: {
        type: {
          type: 'string',
          enum: ['TranslationObject'],
        },
        translation: {
          type: 'object',
          minProperties: MIN_TRANSLATION_LENGTH,
          additionalProperties: {
            type: 'string',
            minLength: MIN_TRANSLATION_LENGTH,
          },
        },
      },
    },
  ],
};

export const ChoiceOptionSchema: JsonSchema = {
  type: 'object',
  required: ['value', 'label'],
  properties: {
    value: {
      type: 'string',
    },
  },
  allOf: [
    {
      properties: {
        label: TranslatableOptionSchema,
      },
    },
  ],
};

export const TableColumnOptionSchema: JsonSchema = {
  type: 'object',
  required: ['propertyId', 'label'],
  properties: {
    propertyId: {
      type: 'string',
      minLength: MIN_TRANSLATION_LENGTH,
    },
    choices: {
      type: 'array',
      minItems: MIN_TRANSLATION_LENGTH,
      items: ChoiceOptionSchema,
    },
  },
  allOf: [
    {
      properties: {
        label: TranslatableOptionSchema,
      },
    },
  ],
};

export const CardFieldOptionSchema: JsonSchema = {
  type: 'object',
  required: ['propertyId', 'label'],
  properties: {
    propertyId: {
      type: 'string',
      minLength: MIN_TRANSLATION_LENGTH,
    },
    monospace: {
      type: 'boolean',
    },
    multiline: {
      type: 'boolean',
    },
    span: {
      type: 'string',
      enum: ['2', 'all'],
    },
  },
  allOf: [
    {
      properties: {
        label: TranslatableOptionSchema,
      },
    },
  ],
};
