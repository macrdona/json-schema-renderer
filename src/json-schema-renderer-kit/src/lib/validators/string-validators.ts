import { CustomValidatorFn, JsonSchemaType } from '@macrdona/json-schema-renderer-core';
import { LanguageCode } from './language-code';
import { ValidationErrorType } from './validation-error-type';
import {
  asCustomValidatorToken,
  createError,
  isEmptyValue,
  primaryType,
  type ValidatorTranslation,
} from './validator-utils';

const MinLengthMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Must be at least {{minLength}} characters.',
  [LanguageCode.Spanish]: 'Debe tener al menos {{minLength}} caracteres.',
};
const MaxLengthMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Must be at most {{maxLength}} characters.',
  [LanguageCode.Spanish]: 'Debe tener como máximo {{maxLength}} caracteres.',
};
const PatternMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Value does not match the required pattern.',
  [LanguageCode.Spanish]: 'El valor no coincide con el patrón requerido.',
};

export const minLengthValidator = asCustomValidatorToken(
  ValidationErrorType.MinLength,
  ({ schema }): CustomValidatorFn => {
    const applies = primaryType(schema) === JsonSchemaType.String && schema.minLength !== undefined;
    const minLength = schema.minLength;

    return (value) => {
      if (!applies || minLength === undefined || isEmptyValue(value) || typeof value !== 'string') {
        return null;
      }

      if (value.length >= minLength) {
        return null;
      }

      return createError(ValidationErrorType.MinLength, MinLengthMessageKey, { minLength });
    };
  },
);

export const maxLengthValidator = asCustomValidatorToken(
  ValidationErrorType.MaxLength,
  ({ schema }): CustomValidatorFn => {
    const applies = primaryType(schema) === JsonSchemaType.String && schema.maxLength !== undefined;
    const maxLength = schema.maxLength;

    return (value) => {
      if (!applies || maxLength === undefined || isEmptyValue(value) || typeof value !== 'string') {
        return null;
      }

      if (value.length <= maxLength) {
        return null;
      }

      return createError(ValidationErrorType.MaxLength, MaxLengthMessageKey, { maxLength });
    };
  },
);

export const patternValidator = asCustomValidatorToken(
  ValidationErrorType.Pattern,
  ({ schema }): CustomValidatorFn => {
    const applies = primaryType(schema) === JsonSchemaType.String && schema.pattern !== undefined;
    const pattern = schema.pattern;
    const expression =
      pattern === undefined
        ? null
        : (() => {
            try {
              return new RegExp(pattern);
            } catch {
              return null;
            }
          })();

    return (value) => {
      if (!applies || expression === null || isEmptyValue(value) || typeof value !== 'string') {
        return null;
      }

      if (expression.test(value)) {
        return null;
      }

      return createError(ValidationErrorType.Pattern, PatternMessageKey);
    };
  },
);
