import { CustomValidatorFn, JsonSchemaType } from '@macrdona/json-schema-renderer-core';
import { LanguageCode } from './language-code';
import { ValidationErrorType } from './validation-error-type';
import {
  asCustomValidatorToken,
  createError,
  isEmptyValue,
  isPrimitiveArraySchema,
  primaryType,
  resolveItemsSchema,
  valuesEqual,
  type ValidatorTranslation,
} from './validator-utils';

const EnumMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Value must be one of the allowed options.',
  [LanguageCode.Spanish]: 'El valor debe ser una de las opciones permitidas.',
};
const ConstMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Value must equal the required constant.',
  [LanguageCode.Spanish]: 'El valor debe ser igual a la constante requerida.',
};

function createPrimitiveEnumValidator(enumValues: readonly unknown[]): CustomValidatorFn {
  return (value) => {
    if (isEmptyValue(value)) {
      return null;
    }

    if (enumValues.some((allowed) => valuesEqual(value, allowed))) {
      return null;
    }

    return createError(ValidationErrorType.Enum, EnumMessageKey);
  };
}

function createPrimitiveArrayEnumValidator(enumValues: readonly unknown[]): CustomValidatorFn {
  return (value) => {
    if (isEmptyValue(value) || !Array.isArray(value)) {
      return null;
    }

    const invalid = value.some(
      (entry) => !enumValues.some((allowed) => valuesEqual(entry, allowed)),
    );
    if (!invalid) {
      return null;
    }

    return createError(ValidationErrorType.Enum, EnumMessageKey);
  };
}

export const enumValidator = asCustomValidatorToken(
  ValidationErrorType.Enum,
  ({ schema, rootSchema }): CustomValidatorFn => {
    if (isPrimitiveArraySchema(schema, rootSchema)) {
      const itemsSchema = resolveItemsSchema(schema, rootSchema);
      const enumValues = schema.enum ?? itemsSchema?.enum;
      if (enumValues === undefined) {
        return () => null;
      }

      return createPrimitiveArrayEnumValidator(enumValues);
    }

    const type = primaryType(schema);
    if (schema.enum === undefined || type === null || type === JsonSchemaType.Array) {
      return () => null;
    }

    return createPrimitiveEnumValidator(schema.enum);
  },
);

export const constValidator = asCustomValidatorToken(
  ValidationErrorType.Const,
  ({ schema }): CustomValidatorFn => {
    const applies = schema.const !== undefined;
    const expected = schema.const;

    return (value) => {
      if (!applies || isEmptyValue(value)) {
        return null;
      }

      if (valuesEqual(value, expected)) {
        return null;
      }

      return createError(ValidationErrorType.Const, ConstMessageKey);
    };
  },
);
