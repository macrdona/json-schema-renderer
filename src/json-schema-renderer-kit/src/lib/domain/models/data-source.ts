import { type Translatable } from '@macrdona/json-schema-renderer-core';
import { Observable } from 'rxjs';

export type DataSourceOptions = ReadonlyMap<string, Translatable>;

export type AsyncDataSource = Observable<DataSourceOptions>;

export type MultiDataSource = (parameter: unknown) => Observable<DataSourceOptions>;
