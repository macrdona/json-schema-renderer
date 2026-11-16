import { CustomValidatorFn } from '@macrdona/json-schema-renderer-core';
import { LanguageCode } from './language-code';
import { ValidationErrorType } from './validation-error-type';
import {
  asCustomValidatorToken,
  allowsNull,
  createError,
  isEmptyValue,
  isRequiredProperty,
  type ValidatorTranslation,
} from './validator-utils';

const MessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'This field is required.',
  [LanguageCode.Spanish]: 'Este campo es obligatorio.',
};

export const requiredValidator = asCustomValidatorToken(
  ValidationErrorType.Required,
  ({ schema, rootSchema, propertyId }): CustomValidatorFn => {
    const applies = isRequiredProperty(rootSchema, propertyId) && !allowsNull(schema);

    return (value) => {
      if (!applies || !isEmptyValue(value)) {
        return null;
      }

      return createError(ValidationErrorType.Required, MessageKey);
    };
  },
);
