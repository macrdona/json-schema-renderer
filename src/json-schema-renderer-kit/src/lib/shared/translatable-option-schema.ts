import {
  JsonSchemaType,
  TranslatableType,
  type JsonSchema,
} from '@macrdona/json-schema-renderer-core';
import { FieldCardSpan } from './card-fields';

const MIN_TRANSLATION_LENGTH = 1;
const FIELD_CARD_SPANS = Object.values(FieldCardSpan);

export const TranslatableOptionSchema: JsonSchema = {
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
      enum: [...FIELD_CARD_SPANS],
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
