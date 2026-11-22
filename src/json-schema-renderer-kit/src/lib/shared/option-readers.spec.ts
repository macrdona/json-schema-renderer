import { TranslatableType } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../errors';
import {
  type ElementOptions,
  readChoiceArray,
  readEnum,
  readInteger,
  readOptionalString,
  readOptionalTranslatable,
  readString,
  readStringArray,
  readTableColumnOptions,
  readTranslatable,
  readTranslatableArray,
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

  describe('readTranslatable', () => {
    it('should return a TranslationKey value', () => {
      const translatable = {
        type: TranslatableType.TranslationKey,
        translation: 'form.label',
      };

      const result = readTranslatable({ key: translatable }, 'key', 'fallback');

      expect(result).toEqual(translatable);
    });

    it('should return a TranslationObject value', () => {
      const translatable = {
        type: TranslatableType.TranslationObject,
        translation: { en: 'Name', es: 'Nombre' },
      };

      const result = readTranslatable({ key: translatable }, 'key', 'fallback');

      expect(result).toEqual(translatable);
    });

    it('should wrap the fallback when the value is not translatable', () => {
      const result = readTranslatable({ key: 'value' }, 'key', 'fallback');

      expect(result).toEqual({ type: TranslatableType.TranslationKey, translation: 'fallback' });
    });
  });

  describe('readOptionalTranslatable', () => {
    it('should return a TranslationKey value', () => {
      const translatable = {
        type: TranslatableType.TranslationKey,
        translation: 'form.label',
      };

      const result = readOptionalTranslatable({ key: translatable }, 'key');

      expect(result).toEqual(translatable);
    });

    it('should return a TranslationObject value', () => {
      const translatable = {
        type: TranslatableType.TranslationObject,
        translation: { en: 'Name', es: 'Nombre' },
      };

      const result = readOptionalTranslatable({ key: translatable }, 'key');

      expect(result).toEqual(translatable);
    });

    it('should return undefined when the value is not translatable', () => {
      const result = readOptionalTranslatable({ key: 'value' }, 'key');

      expect(result).toBeUndefined();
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

  describe('readTranslatableArray', () => {
    const fallback = [{ type: TranslatableType.TranslationKey, translation: 'Fallback' }];
    const item = { type: TranslatableType.TranslationKey, translation: 'Alpha' };

    it('should return translatable items', () => {
      const result = readTranslatableArray({ key: [item] }, 'key', fallback);

      expect(result).toEqual([item]);
    });

    it('should return an empty array when items is empty', () => {
      const result = readTranslatableArray({ key: [] }, 'key', fallback);

      expect(result).toEqual([]);
    });

    it('should return the fallback when the value is not a translatable array', () => {
      const result = readTranslatableArray({ key: ['Alpha'] }, 'key', fallback);

      expect(result).toBe(fallback);
    });
  });

  describe('readChoiceArray', () => {
    const fallback = [
      {
        value: 'x',
        label: { type: TranslatableType.TranslationKey, translation: 'X' },
      },
    ];
    const choice = {
      value: 'a',
      label: { type: TranslatableType.TranslationKey, translation: 'A' },
    };

    it('should return translatable choices', () => {
      const result = readChoiceArray({ key: [choice] }, 'key', fallback);

      expect(result).toEqual([choice]);
    });

    it('should return an empty array when choices is empty', () => {
      const result = readChoiceArray({ key: [] }, 'key', fallback);

      expect(result).toEqual([]);
    });

    it('should return the fallback when the value is not a choice array', () => {
      const result = readChoiceArray({ key: ['a'] }, 'key', fallback);

      expect(result).toBe(fallback);
    });
  });

  describe('readTableColumnOptions', () => {
    const column = {
      propertyId: 'name',
      label: { type: TranslatableType.TranslationKey, translation: 'Name' },
    };

    it('should return table column options', () => {
      const result = readTableColumnOptions({ columns: [column] }, 'columns');

      expect(result).toEqual([column]);
    });

    it('should return table column options with choices', () => {
      const withChoices = {
        ...column,
        choices: [
          {
            value: 'acme',
            label: { type: TranslatableType.TranslationKey, translation: 'Acme' },
          },
        ],
      };

      const result = readTableColumnOptions({ columns: [withChoices] }, 'columns');

      expect(result).toEqual([withChoices]);
    });

    it('should return an empty array when columns is missing or empty', () => {
      expect(readTableColumnOptions(undefined, 'columns')).toEqual([]);
      expect(readTableColumnOptions({ columns: [] }, 'columns')).toEqual([]);
      expect(readTableColumnOptions({ other: [column] }, 'columns')).toEqual([]);
    });

    it('should throw when a column label is not translatable', () => {
      expect(() =>
        readTableColumnOptions(
          {
            columns: [column, { propertyId: 'qty', label: 'Qty' }],
          },
          'columns',
        ),
      ).toThrow(JsonSchemaRendererKitError);
      expect(() =>
        readTableColumnOptions(
          {
            columns: [column, { propertyId: 'qty', label: 'Qty' }],
          },
          'columns',
        ),
      ).toThrow(
        '[json-schema-renderer-kit] Invalid table column definition for "qty": label must be a Translatable.',
      );
    });

    it('should throw when a column entry is not an object', () => {
      expect(() => readTableColumnOptions({ columns: ['name'] }, 'columns')).toThrow(
        JsonSchemaRendererKitError,
      );
      expect(() => readTableColumnOptions({ columns: ['name'] }, 'columns')).toThrow(
        '[json-schema-renderer-kit] Invalid table column definition: expected an object with propertyId and label.',
      );
    });

    it('should throw when propertyId is missing', () => {
      expect(() =>
        readTableColumnOptions(
          {
            columns: [{ label: { type: TranslatableType.TranslationKey, translation: 'Name' } }],
          },
          'columns',
        ),
      ).toThrow(JsonSchemaRendererKitError);
      expect(() =>
        readTableColumnOptions(
          {
            columns: [{ label: { type: TranslatableType.TranslationKey, translation: 'Name' } }],
          },
          'columns',
        ),
      ).toThrow(
        '[json-schema-renderer-kit] Invalid table column definition: propertyId must be a non-empty string and label must be a Translatable.',
      );
    });
  });
});
