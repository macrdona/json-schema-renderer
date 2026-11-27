import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslatableType } from '@macrdona/json-schema-renderer-core';
import { firstValueFrom, of, Subject } from 'rxjs';
import { vi } from 'vitest';
import { JsonSchemaRendererKitError } from '../../../errors';
import { DataSourceOptions } from '../../models';
import { DataSourceApi } from './data-source-api';

describe('DataSourceApiTests', () => {
  let service: DataSourceApi;

  const controlId = 'country';
  const label = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });
  const options = (entries: readonly [string, string][]): DataSourceOptions =>
    new Map(entries.map(([value, translation]) => [value, label(translation)]));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [DataSourceApi],
    }).compileComponents();

    service = TestBed.inject(DataSourceApi);
  });

  describe('registerAsync', () => {
    it('should throw when an async data source is already registered for the control', () => {
      service.registerAsync(controlId, of(options([['pe', 'Peru']])));

      expect(() => service.registerAsync(controlId, of(options([['cl', 'Chile']])))).toThrow(
        JsonSchemaRendererKitError,
      );
      expect(() => service.registerAsync(controlId, of(options([['cl', 'Chile']])))).toThrow(
        '[json-schema-renderer-kit] An async data source is already registered for control "country".',
      );
    });
  });

  describe('getAsync', () => {
    it('should return undefined when no async data source is registered', () => {
      expect(service.getAsync(controlId)).toBeUndefined();
    });

    it('should return the registered options', async () => {
      const source = options([['pe', 'Peru']]);
      service.registerAsync(controlId, of(source));

      const result = await firstValueFrom(service.getAsync(controlId)!);

      expect(result).toEqual(source);
    });

    it('should resolve a late-emitting source only once', async () => {
      const subject = new Subject<DataSourceOptions>();
      service.registerAsync(controlId, subject.asObservable());
      const first = options([['pe', 'Peru']]);
      const second = options([['cl', 'Chile']]);

      const firstResult = firstValueFrom(service.getAsync(controlId)!);
      const secondResult = firstValueFrom(service.getAsync(controlId)!);
      subject.next(first);
      subject.next(second);

      expect(await firstResult).toEqual(first);
      expect(await secondResult).toEqual(first);
    });
  });

  describe('registerMulti', () => {
    it('should throw when a multi data source is already registered for the control', () => {
      const source = () => of(options([['lima', 'Lima']]));
      service.registerMulti(controlId, source);

      expect(() => service.registerMulti(controlId, source)).toThrow(JsonSchemaRendererKitError);
      expect(() => service.registerMulti(controlId, source)).toThrow(
        '[json-schema-renderer-kit] A multi data source is already registered for control "country".',
      );
    });
  });

  describe('getMulti', () => {
    it('should return undefined when no multi data source is registered', () => {
      expect(service.getMulti(controlId, 'pe')).toBeUndefined();
    });

    it('should pass the parameter to the registered function and return its options', async () => {
      const source = vi.fn((parameter: unknown) => of(options([[String(parameter), 'Label']])));
      service.registerMulti(controlId, source);

      const result = await firstValueFrom(service.getMulti(controlId, 'pe')!);

      expect(source).toHaveBeenCalledWith('pe');
      expect(result).toEqual(options([['pe', 'Label']]));
    });

    it('should resolve the observable once per function call', async () => {
      const first = options([['lima', 'Lima']]);
      const second = options([['cusco', 'Cusco']]);
      const subject = new Subject<DataSourceOptions>();
      const source = vi.fn(() => subject.asObservable());
      service.registerMulti(controlId, source);

      const firstCall = firstValueFrom(service.getMulti(controlId, 'pe')!);
      subject.next(first);
      subject.next(second);

      expect(await firstCall).toEqual(first);
      expect(source).toHaveBeenCalledTimes(1);

      const nextSubject = new Subject<DataSourceOptions>();
      source.mockReturnValueOnce(nextSubject.asObservable());
      const secondCall = firstValueFrom(service.getMulti(controlId, 'pe')!);
      nextSubject.next(second);

      expect(await secondCall).toEqual(second);
      expect(source).toHaveBeenCalledTimes(2);
    });
  });
});
