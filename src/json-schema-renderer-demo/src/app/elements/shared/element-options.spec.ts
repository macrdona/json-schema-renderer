import { TranslatableType } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererDemoError } from '../../errors/json-schema-renderer-demo-error';
import { readTableColumnOptions } from './element-options';

describe('ElementOptionsTests', () => {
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
      ).toThrow(JsonSchemaRendererDemoError);
      expect(() =>
        readTableColumnOptions(
          {
            columns: [column, { propertyId: 'qty', label: 'Qty' }],
          },
          'columns',
        ),
      ).toThrow(
        '[json-schema-renderer-demo] Invalid table column definition for "qty": label must be a Translatable.',
      );
    });

    it('should throw when a column entry is not an object', () => {
      expect(() => readTableColumnOptions({ columns: ['name'] }, 'columns')).toThrow(
        JsonSchemaRendererDemoError,
      );
      expect(() => readTableColumnOptions({ columns: ['name'] }, 'columns')).toThrow(
        '[json-schema-renderer-demo] Invalid table column definition: expected an object with propertyId and label.',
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
      ).toThrow(JsonSchemaRendererDemoError);
      expect(() =>
        readTableColumnOptions(
          {
            columns: [{ label: { type: TranslatableType.TranslationKey, translation: 'Name' } }],
          },
          'columns',
        ),
      ).toThrow(
        '[json-schema-renderer-demo] Invalid table column definition: propertyId must be a non-empty string and label must be a Translatable.',
      );
    });
  });
});
