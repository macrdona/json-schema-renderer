import { CustomValidatorFn, JsonSchemaType } from '@macrdona/json-schema-renderer-core';
import { LanguageCode } from './language-code';
import { ValidationErrorType } from './validation-error-type';
import { ValidationFormat } from './validation-format';
import {
  asCustomValidatorToken,
  createError,
  isEmptyValue,
  primaryType,
  type ValidatorTranslation,
} from './validator-utils';

const EmailMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Enter a valid email address.',
  [LanguageCode.Spanish]: 'Introduzca una dirección de correo válida.',
};
const UrlMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Enter a valid http or https URL.',
  [LanguageCode.Spanish]: 'Introduzca una URL http o https válida.',
};
const PhoneMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Enter a valid international phone number.',
  [LanguageCode.Spanish]: 'Introduzca un número de teléfono internacional válido.',
};
const UsPhoneMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Enter a valid US phone number.',
  [LanguageCode.Spanish]: 'Introduzca un número de teléfono de EE. UU. válido.',
};

const EmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PhoneSeparatorPattern = /[\s().-]/g;
const InternationalPhoneNumberPattern = /^\+[1-9]\d{1,14}$/;
const USPhoneNumberPattern = /^(?:\+?1)?([2-9]\d{2})([2-9]\d{2})(\d{4})$/;
const HttpProtocol = 'http:';
const HttpsProtocol = 'https:';

function isValidEmail(value: string): boolean {
  return EmailPattern.test(value);
}

function isValidUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === HttpProtocol || parsed.protocol === HttpsProtocol;
  } catch {
    return false;
  }
}

function isValidPhone(value: string): boolean {
  const normalized = value.replace(PhoneSeparatorPattern, '');
  return InternationalPhoneNumberPattern.test(normalized);
}

function isValidUsPhone(value: string): boolean {
  const normalized = value.replace(PhoneSeparatorPattern, '');
  return USPhoneNumberPattern.test(normalized);
}

export const formatValidator = asCustomValidatorToken(
  ValidationErrorType.Format,
  ({ schema }): CustomValidatorFn => {
    const applies = primaryType(schema) === JsonSchemaType.String && schema.format !== undefined;
    const format = schema.format;

    return (value) => {
      if (!applies || format === undefined || isEmptyValue(value) || typeof value !== 'string') {
        return null;
      }

      switch (format) {
        case ValidationFormat.Email:
          return isValidEmail(value)
            ? null
            : createError(ValidationErrorType.Format, EmailMessageKey);
        case ValidationFormat.Url:
          return isValidUrl(value) ? null : createError(ValidationErrorType.Format, UrlMessageKey);
        case ValidationFormat.Phone:
          return isValidPhone(value)
            ? null
            : createError(ValidationErrorType.Format, PhoneMessageKey);
        case ValidationFormat.UsPhone:
          return isValidUsPhone(value)
            ? null
            : createError(ValidationErrorType.Format, UsPhoneMessageKey);
        default:
          return null;
      }
    };
  },
);
