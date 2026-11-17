import { CustomValidatorFn, JsonSchemaType } from '@macrdona/json-schema-renderer-core';
import { LanguageCode } from './language-code';
import { ValidationErrorType } from './validation-error-type';
import {
  asCustomValidatorToken,
  createError,
  isEmptyValue,
  isPrimitiveArraySchema,
  primaryType,
  type ValidatorTranslation,
} from './validator-utils';

const MessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Value must be of type {{expectedType}}.',
  [LanguageCode.Spanish]: 'El valor debe ser de tipo {{expectedType}}.',
};

function matchesType(value: unknown, expectedType: JsonSchemaType): boolean {
  switch (expectedType) {
    case JsonSchemaType.String:
      return typeof value === 'string';
    case JsonSchemaType.Number:
      return typeof value === 'number' && Number.isFinite(value);
    case JsonSchemaType.Integer:
      return typeof value === 'number' && Number.isInteger(value);
    case JsonSchemaType.Boolean:
      return typeof value === 'boolean';
    case JsonSchemaType.Jsonb:
      return typeof value === 'object' && value !== null && !Array.isArray(value);
    case JsonSchemaType.Array:
      return Array.isArray(value);
    default:
      return false;
  }
}

export const typeValidator = asCustomValidatorToken(
  ValidationErrorType.Type,
  ({ schema, rootSchema }): CustomValidatorFn => {
    const type = primaryType(schema);
    const applies =
      type === JsonSchemaType.String ||
      type === JsonSchemaType.Number ||
      type === JsonSchemaType.Integer ||
      type === JsonSchemaType.Boolean ||
      type === JsonSchemaType.Jsonb ||
      isPrimitiveArraySchema(schema, rootSchema);

    return (value) => {
      if (!applies || type === null || isEmptyValue(value)) {
        return null;
      }

      if (matchesType(value, type)) {
        return null;
      }

      return createError(ValidationErrorType.Type, MessageKey, { expectedType: type });
    };
  },
);
