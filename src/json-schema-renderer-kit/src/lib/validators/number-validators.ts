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

const MinimumMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Must be greater than or equal to {{minimum}}.',
  [LanguageCode.Spanish]: 'Debe ser mayor o igual que {{minimum}}.',
};
const MaximumMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Must be less than or equal to {{maximum}}.',
  [LanguageCode.Spanish]: 'Debe ser menor o igual que {{maximum}}.',
};
const ExclusiveMinimumMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Must be greater than {{exclusiveMinimum}}.',
  [LanguageCode.Spanish]: 'Debe ser mayor que {{exclusiveMinimum}}.',
};
const ExclusiveMaximumMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Must be less than {{exclusiveMaximum}}.',
  [LanguageCode.Spanish]: 'Debe ser menor que {{exclusiveMaximum}}.',
};
const MultipleOfMessageKey: ValidatorTranslation = {
  [LanguageCode.English]: 'Must be a multiple of {{multipleOf}}.',
  [LanguageCode.Spanish]: 'Debe ser un múltiplo de {{multipleOf}}.',
};

function isNumberType(type: JsonSchemaType | null): boolean {
  return type === JsonSchemaType.Number || type === JsonSchemaType.Integer;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export const minimumValidator = asCustomValidatorToken(
  ValidationErrorType.Minimum,
  ({ schema }): CustomValidatorFn => {
    const type = primaryType(schema);
    const applies = isNumberType(type) && schema.minimum !== undefined;
    const minimum = schema.minimum;

    return (value) => {
      if (!applies || minimum === undefined || isEmptyValue(value) || !isFiniteNumber(value)) {
        return null;
      }

      if (value >= minimum) {
        return null;
      }

      return createError(ValidationErrorType.Minimum, MinimumMessageKey, { minimum });
    };
  },
);

export const maximumValidator = asCustomValidatorToken(
  ValidationErrorType.Maximum,
  ({ schema }): CustomValidatorFn => {
    const type = primaryType(schema);
    const applies = isNumberType(type) && schema.maximum !== undefined;
    const maximum = schema.maximum;

    return (value) => {
      if (!applies || maximum === undefined || isEmptyValue(value) || !isFiniteNumber(value)) {
        return null;
      }

      if (value <= maximum) {
        return null;
      }

      return createError(ValidationErrorType.Maximum, MaximumMessageKey, { maximum });
    };
  },
);

export const exclusiveMinimumValidator = asCustomValidatorToken(
  ValidationErrorType.ExclusiveMinimum,
  ({ schema }): CustomValidatorFn => {
    const type = primaryType(schema);
    const applies = isNumberType(type) && schema.exclusiveMinimum !== undefined;
    const exclusiveMinimum = schema.exclusiveMinimum;

    return (value) => {
      if (
        !applies ||
        exclusiveMinimum === undefined ||
        isEmptyValue(value) ||
        !isFiniteNumber(value)
      ) {
        return null;
      }

      if (value > exclusiveMinimum) {
        return null;
      }

      return createError(ValidationErrorType.ExclusiveMinimum, ExclusiveMinimumMessageKey, {
        exclusiveMinimum,
      });
    };
  },
);

export const exclusiveMaximumValidator = asCustomValidatorToken(
  ValidationErrorType.ExclusiveMaximum,
  ({ schema }): CustomValidatorFn => {
    const type = primaryType(schema);
    const applies = isNumberType(type) && schema.exclusiveMaximum !== undefined;
    const exclusiveMaximum = schema.exclusiveMaximum;

    return (value) => {
      if (
        !applies ||
        exclusiveMaximum === undefined ||
        isEmptyValue(value) ||
        !isFiniteNumber(value)
      ) {
        return null;
      }

      if (value < exclusiveMaximum) {
        return null;
      }

      return createError(ValidationErrorType.ExclusiveMaximum, ExclusiveMaximumMessageKey, {
        exclusiveMaximum,
      });
    };
  },
);

export const multipleOfValidator = asCustomValidatorToken(
  ValidationErrorType.MultipleOf,
  ({ schema }): CustomValidatorFn => {
    const type = primaryType(schema);
    const applies = isNumberType(type) && schema.multipleOf !== undefined;
    const multipleOf = schema.multipleOf;

    return (value) => {
      if (
        !applies ||
        multipleOf === undefined ||
        !Number.isInteger(multipleOf) ||
        multipleOf <= 0 ||
        isEmptyValue(value) ||
        !isFiniteNumber(value)
      ) {
        return null;
      }

      if ((value / multipleOf) % 1 === 0) {
        return null;
      }

      return createError(ValidationErrorType.MultipleOf, MultipleOfMessageKey, { multipleOf });
    };
  },
);
