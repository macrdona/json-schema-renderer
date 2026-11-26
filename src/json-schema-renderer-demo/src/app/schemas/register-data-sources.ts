import { TranslatableType } from '@macrdona/json-schema-renderer-core';
import { DataSourceApi, type DataSourceOptions } from '@macrdona/json-schema-renderer-kit';
import { of } from 'rxjs';

export function translationKeyOptions(values: readonly string[]): DataSourceOptions {
  return new Map(
    values.map((value) => [value, { type: TranslatableType.TranslationKey, translation: value }]),
  );
}

export function registerAsyncSources(
  dataSourceApi: DataSourceApi,
  sources: Readonly<Record<string, DataSourceOptions>>,
): void {
  for (const [controlId, options] of Object.entries(sources)) {
    dataSourceApi.registerAsync(controlId, of(options));
  }
}
