import { InjectionToken } from '@angular/core';
import { type CustomValidatorToken } from '../models/validation';

export const CUSTOM_VALIDATORS_TOKENS = new InjectionToken<CustomValidatorToken>(
  'CUSTOM_VALIDATORS_TOKENS',
);
