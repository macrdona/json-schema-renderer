import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { LoggerService } from '../logger-service/logger-service';
import { LoggerApi } from './logger-api';

describe('LoggerApiTests', () => {
  let service: LoggerApi;
  let loggerService: Mocked<LoggerService>;

  beforeEach(async () => {
    loggerService = {
      error: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
      trace: vi.fn(),
    } as unknown as Mocked<LoggerService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [LoggerApi, { provide: LoggerService, useValue: loggerService }],
    }).compileComponents();

    service = TestBed.inject(LoggerApi);
  });

  describe('error', () => {
    it('should delegate to LoggerService', () => {
      service.error('boom', 'corr-1');

      expect(loggerService.error).toHaveBeenCalledExactlyOnceWith('boom', 'corr-1');
    });
  });

  describe('warn', () => {
    it('should delegate to LoggerService', () => {
      service.warn('careful', 'corr-2');

      expect(loggerService.warn).toHaveBeenCalledExactlyOnceWith('careful', 'corr-2');
    });
  });

  describe('debug', () => {
    it('should delegate to LoggerService', () => {
      service.debug('details');

      expect(loggerService.debug).toHaveBeenCalledExactlyOnceWith('details', undefined);
    });
  });

  describe('trace', () => {
    it('should delegate to LoggerService', () => {
      service.trace('fine-grained', 'corr-4');

      expect(loggerService.trace).toHaveBeenCalledExactlyOnceWith('fine-grained', 'corr-4');
    });
  });
});
