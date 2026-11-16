import { type CustomValidatorToken } from '@macrdona/json-schema-renderer-core';
import { maxItemsValidator, minItemsValidator, uniqueItemsValidator } from './array-validators';
import { constValidator, enumValidator } from './enum-const-validators';
import { formatValidator } from './format-validator';
import {
  exclusiveMaximumValidator,
  exclusiveMinimumValidator,
  maximumValidator,
  minimumValidator,
  multipleOfValidator,
} from './number-validators';
import { requiredValidator } from './required-validator';
import { maxLengthValidator, minLengthValidator, patternValidator } from './string-validators';
import { typeValidator } from './type-validator';

export const KIT_VALIDATORS: readonly CustomValidatorToken[] = [
  typeValidator,
  requiredValidator,
  minLengthValidator,
  maxLengthValidator,
  patternValidator,
  minimumValidator,
  maximumValidator,
  exclusiveMinimumValidator,
  exclusiveMaximumValidator,
  multipleOfValidator,
  minItemsValidator,
  maxItemsValidator,
  uniqueItemsValidator,
  enumValidator,
  constValidator,
  formatValidator,
];
