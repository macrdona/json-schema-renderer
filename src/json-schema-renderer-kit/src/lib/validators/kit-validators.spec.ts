import { describe, expect, test } from 'vitest';
import { KIT_VALIDATORS } from './index';
import { ValidationErrorType } from './validation-error-type';

describe('KIT_VALIDATORS', () => {
  test('should contain 16 validators', () => {
    expect(KIT_VALIDATORS).toHaveLength(16);
  });

  test.each(Object.values(ValidationErrorType).map((type) => ({ type })))(
    'should register a validator named $type',
    ({ type }) => {
      const names = KIT_VALIDATORS.map((validator) => validator.validatorName);

      expect(names).toContain(type);
    },
  );

  test('should only use validator names defined in ValidationErrorType', () => {
    const allowedNames: readonly string[] = Object.values(ValidationErrorType);

    const names = KIT_VALIDATORS.map((validator) => validator.validatorName);

    expect(names.every((name) => allowedNames.includes(name))).toBe(true);
  });

  test('should not contain duplicate validator names', () => {
    const names = KIT_VALIDATORS.map((validator) => validator.validatorName);

    expect(new Set(names).size).toBe(names.length);
  });

  test('should expose each validator as a factory function', () => {
    expect(KIT_VALIDATORS.every((validator) => typeof validator.func === 'function')).toBe(true);
  });
});
