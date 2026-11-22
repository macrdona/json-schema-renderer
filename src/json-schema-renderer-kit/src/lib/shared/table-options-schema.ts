import { JsonSchema, JsonSchemaType } from '@macrdona/json-schema-renderer-core';
import { TableColumnOptionSchema, TranslatableOptionSchema } from './translatable-option-schema';

const ColumnsOption = 'columns';
const CaptionOption = 'caption';
const MIN_COLUMNS = 1;

export function tableOptionsSchema(extraTranslatables: readonly string[] = []): JsonSchema {
  const translatableProperties: Record<string, JsonSchema> = {
    [CaptionOption]: TranslatableOptionSchema,
  };
  for (const key of extraTranslatables) {
    translatableProperties[key] = TranslatableOptionSchema;
  }

  return {
    type: JsonSchemaType.Object,
    required: [ColumnsOption],
    properties: {
      [ColumnsOption]: {
        type: JsonSchemaType.Array,
        minItems: MIN_COLUMNS,
        items: TableColumnOptionSchema,
      },
    },
    allOf: [
      {
        properties: translatableProperties,
      },
    ],
  };
}
