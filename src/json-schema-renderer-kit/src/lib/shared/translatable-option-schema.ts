import {
  JsonSchemaType,
  TranslatableType,
  type JsonSchema,
} from '@macrdona/json-schema-renderer-core';

const MIN_TRANSLATION_LENGTH = 1;

export const TranslatableOptionSchema: JsonSchema = {
  type: JsonSchemaType.Object,
  oneOf: [
    {
      type: JsonSchemaType.Object,
      required: ['type', 'translation'],
      properties: {
        type: {
          type: JsonSchemaType.String,
          enum: [TranslatableType.TranslationKey],
        },
        translation: {
          type: JsonSchemaType.String,
          minLength: MIN_TRANSLATION_LENGTH,
        },
      },
    },
    {
      type: JsonSchemaType.Object,
      required: ['type', 'translation'],
      properties: {
        type: {
          type: JsonSchemaType.String,
          enum: [TranslatableType.TranslationObject],
        },
        translation: {
          type: JsonSchemaType.Object,
          minProperties: MIN_TRANSLATION_LENGTH,
          additionalProperties: {
            type: JsonSchemaType.String,
            minLength: MIN_TRANSLATION_LENGTH,
          },
        },
      },
    },
  ],
};

export const ChoiceOptionSchema: JsonSchema = {
  type: JsonSchemaType.Object,
  required: ['value', 'label'],
  properties: {
    value: {
      type: JsonSchemaType.String,
    },
    label: TranslatableOptionSchema,
  },
};
