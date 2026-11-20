import { type JsonSchema } from '@macrdona/json-schema-renderer-core';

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
          additionalProperties: {
            type: 'string',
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
