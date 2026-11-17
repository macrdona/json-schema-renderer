import {
  type ElementOptions,
  readEnum,
  readInteger,
  readOptionalString,
  readString,
  readStringArray,
} from './option-readers';

describe('OptionReadersTests', () => {
  describe('readString', () => {
    test.each<{ name: string; options: ElementOptions; expected: string }>([
      { name: 'a string value', options: { key: 'value' }, expected: 'value' },
      { name: 'an empty string value', options: { key: '' }, expected: '' },
      { name: 'undefined options', options: undefined, expected: 'fallback' },
      { name: 'a missing key', options: { other: 'value' }, expected: 'fallback' },
      { name: 'a number value', options: { key: 1 }, expected: 'fallback' },
      { name: 'a boolean value', options: { key: true }, expected: 'fallback' },
      { name: 'a null value', options: { key: null }, expected: 'fallback' },
      { name: 'an object value', options: { key: {} }, expected: 'fallback' },
    ])('should resolve $expected for $name', ({ options, expected }) => {
      const result = readString(options, 'key', 'fallback');

      expect(result).toBe(expected);
    });
  });

  describe('readOptionalString', () => {
    test.each<{ name: string; options: ElementOptions; expected: string | undefined }>([
      { name: 'a non-empty string value', options: { key: 'value' }, expected: 'value' },
      { name: 'an empty string value', options: { key: '' }, expected: undefined },
      { name: 'undefined options', options: undefined, expected: undefined },
      { name: 'a missing key', options: { other: 'value' }, expected: undefined },
      { name: 'a number value', options: { key: 1 }, expected: undefined },
      { name: 'a null value', options: { key: null }, expected: undefined },
      { name: 'an array value', options: { key: ['a'] }, expected: undefined },
    ])('should resolve $expected for $name', ({ options, expected }) => {
      const result = readOptionalString(options, 'key');

      expect(result).toBe(expected);
    });
  });

  describe('readInteger', () => {
    test.each<{ name: string; options: ElementOptions; expected: number }>([
      { name: 'a positive integer', options: { key: 4 }, expected: 4 },
      { name: 'zero', options: { key: 0 }, expected: 0 },
      { name: 'a negative integer', options: { key: -2 }, expected: -2 },
      { name: 'undefined options', options: undefined, expected: 7 },
      { name: 'a missing key', options: { other: 4 }, expected: 7 },
      { name: 'a fractional number', options: { key: 1.5 }, expected: 7 },
      { name: 'NaN', options: { key: Number.NaN }, expected: 7 },
      { name: 'Infinity', options: { key: Number.POSITIVE_INFINITY }, expected: 7 },
      { name: 'a numeric string', options: { key: '4' }, expected: 7 },
      { name: 'a null value', options: { key: null }, expected: 7 },
    ])('should resolve $expected for $name', ({ options, expected }) => {
      const result = readInteger(options, 'key', 7);

      expect(result).toBe(expected);
    });
  });

  describe('readEnum', () => {
    const allowed = ['a', 'b', 'c'] as const;

    test.each<{ name: string; options: ElementOptions; expected: string }>([
      { name: 'the first allowed value', options: { key: 'a' }, expected: 'a' },
      { name: 'the last allowed value', options: { key: 'c' }, expected: 'c' },
      { name: 'a value outside the allowed list', options: { key: 'z' }, expected: 'b' },
      { name: 'a differently cased value', options: { key: 'A' }, expected: 'b' },
      { name: 'undefined options', options: undefined, expected: 'b' },
      { name: 'a missing key', options: { other: 'a' }, expected: 'b' },
      { name: 'a number value', options: { key: 1 }, expected: 'b' },
      { name: 'a null value', options: { key: null }, expected: 'b' },
    ])('should resolve $expected for $name', ({ options, expected }) => {
      const result = readEnum(options, 'key', allowed, 'b');

      expect(result).toBe(expected);
    });

    it('should resolve the fallback when the allowed list is empty', () => {
      const result = readEnum({ key: 'a' }, 'key', [], 'fallback');

      expect(result).toBe('fallback');
    });
  });

  describe('readStringArray', () => {
    const fallback = ['x', 'y'];

    test.each<{ name: string; options: ElementOptions; expected: readonly string[] }>([
      { name: 'an array of strings', options: { key: ['a', 'b'] }, expected: ['a', 'b'] },
      { name: 'an empty array', options: { key: [] }, expected: [] },
      { name: 'undefined options', options: undefined, expected: fallback },
      { name: 'a missing key', options: { other: ['a'] }, expected: fallback },
      { name: 'a string value', options: { key: 'a' }, expected: fallback },
      { name: 'an array with a number', options: { key: ['a', 1] }, expected: fallback },
      { name: 'an array with a null', options: { key: ['a', null] }, expected: fallback },
      { name: 'an object value', options: { key: { 0: 'a' } }, expected: fallback },
      { name: 'a null value', options: { key: null }, expected: fallback },
    ])('should resolve $expected for $name', ({ options, expected }) => {
      const result = readStringArray(options, 'key', fallback);

      expect(result).toEqual(expected);
    });

    it('should return the same fallback reference when the value is invalid', () => {
      const result = readStringArray({ key: 1 }, 'key', fallback);

      expect(result).toBe(fallback);
    });
  });
});
