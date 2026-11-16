import { CustomValidatorFn } from '@macrdona/json-schema-renderer-core';
import { LanguageCode } from './language-code';
import { ValidationErrorType } from './validation-error-type';
import {
  asCustomValidatorToken,
  createError,
  isEmptyValue,
  isPrimitiveArraySchema,
  valuesEqual,
  type ValidatorTranslation,
} from './validator-utils';

const MinItemsMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Must contain at least {{minItems}} items.',
  [LanguageCode.Spanish]: 'Debe contener al menos {{minItems}} elementos.',
};
const MaxItemsMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Must contain at most {{maxItems}} items.',
  [LanguageCode.Spanish]: 'Debe contener como máximo {{maxItems}} elementos.',
};
const UniqueItemsMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Items must be unique.',
  [LanguageCode.Spanish]: 'Los elementos deben ser únicos.',
};

export const minItemsValidator = asCustomValidatorToken(
  ValidationErrorType.MinItems,
  ({ schema, rootSchema }): CustomValidatorFn => {
    const applies = isPrimitiveArraySchema(schema, rootSchema) && schema.minItems !== undefined;
    const minItems = schema.minItems;

    return (value) => {
      if (!applies || minItems === undefined || !Array.isArray(value)) {
        return null;
      }

      if (value.length >= minItems) {
        return null;
      }

      return createError(ValidationErrorType.MinItems, MinItemsMessageKey, { minItems });
    };
  },
);

export const maxItemsValidator = asCustomValidatorToken(
  ValidationErrorType.MaxItems,
  ({ schema, rootSchema }): CustomValidatorFn => {
    const applies = isPrimitiveArraySchema(schema, rootSchema) && schema.maxItems !== undefined;
    const maxItems = schema.maxItems;

    return (value) => {
      if (!applies || maxItems === undefined || isEmptyValue(value) || !Array.isArray(value)) {
        return null;
      }

      if (value.length <= maxItems) {
        return null;
      }

      return createError(ValidationErrorType.MaxItems, MaxItemsMessageKey, { maxItems });
    };
  },
);

export const uniqueItemsValidator = asCustomValidatorToken(
  ValidationErrorType.UniqueItems,
  ({ schema, rootSchema }): CustomValidatorFn => {
    const applies = isPrimitiveArraySchema(schema, rootSchema) && schema.uniqueItems === true;

    return (value) => {
      if (!applies || isEmptyValue(value) || !Array.isArray(value)) {
        return null;
      }

      for (let index = 0; index < value.length; index += 1) {
        for (let compareIndex = index + 1; compareIndex < value.length; compareIndex += 1) {
          if (valuesEqual(value[index], value[compareIndex])) {
            return createError(ValidationErrorType.UniqueItems, UniqueItemsMessageKey);
          }
        }
      }

      return null;
    };
  },
);
