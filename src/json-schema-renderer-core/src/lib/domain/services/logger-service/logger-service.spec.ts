import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { LogLevel } from '../../constants';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';
import { LoggerService } from './logger-service';

describe('LoggerServiceTests', () => {
  let service: LoggerService;
  let systemConfigurationService: Mocked<SystemConfigurationService>;
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;
  let infoSpy: ReturnType<typeof vi.spyOn>;
  let debugSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    systemConfigurationService = {
      getLogLevel: vi.fn(),
    } as unknown as Mocked<SystemConfigurationService>;

    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    infoSpy = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => undefined);

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        LoggerService,
        { provide: SystemConfigurationService, useValue: systemConfigurationService },
      ],
    }).compileComponents();

    service = TestBed.inject(LoggerService);
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    infoSpy.mockRestore();
    debugSpy.mockRestore();
  });

  describe('error', () => {
    it('should write an error when the configured level allows it', () => {
      systemConfigurationService.getLogLevel.mockReturnValue(LogLevel.Error);

      service.error('boom');

      expect(errorSpy).toHaveBeenCalledOnce();
      expect(errorSpy.mock.calls[0]![0]).toBe('[json-schema-renderer] boom');
    });

    it('should include a correlation id when provided', () => {
      systemConfigurationService.getLogLevel.mockReturnValue(LogLevel.Error);

      service.error('boom', 'corr-1');

      expect(errorSpy).toHaveBeenCalledOnce();
      expect(errorSpy.mock.calls[0]![0]).toBe('[json-schema-renderer] [corr-1] boom');
    });

    test.each([
      { level: LogLevel.Error, logs: true },
      { level: LogLevel.Warn, logs: true },
      { level: LogLevel.Debug, logs: true },
      { level: LogLevel.Trace, logs: true },
    ])('should log only to console.error at level $level: $logs', ({ level, logs }) => {
      systemConfigurationService.getLogLevel.mockReturnValue(level);

      service.error('message');

      expect(errorSpy).toHaveBeenCalledTimes(logs ? 1 : 0);
      expect(warnSpy).not.toHaveBeenCalled();
      expect(infoSpy).not.toHaveBeenCalled();
      expect(debugSpy).not.toHaveBeenCalled();
    });
  });

  describe('warn', () => {
    it('should write a warning when the configured level allows it', () => {
      systemConfigurationService.getLogLevel.mockReturnValue(LogLevel.Warn);

      service.warn('careful');

      expect(warnSpy).toHaveBeenCalledOnce();
      expect(warnSpy.mock.calls[0]![0]).toBe('[json-schema-renderer] careful');
    });

    it('should include a correlation id when provided', () => {
      systemConfigurationService.getLogLevel.mockReturnValue(LogLevel.Warn);

      service.warn('careful', 'corr-2');

      expect(warnSpy).toHaveBeenCalledOnce();
      expect(warnSpy.mock.calls[0]![0]).toBe('[json-schema-renderer] [corr-2] careful');
    });

    it('should not write a warning when only errors are enabled', () => {
      systemConfigurationService.getLogLevel.mockReturnValue(LogLevel.Error);

      service.warn('careful');

      expect(warnSpy).not.toHaveBeenCalled();
    });

    test.each([
      { level: LogLevel.Error, logs: false },
      { level: LogLevel.Warn, logs: true },
      { level: LogLevel.Debug, logs: true },
      { level: LogLevel.Trace, logs: true },
    ])('should log only to console.warn at level $level: $logs', ({ level, logs }) => {
      systemConfigurationService.getLogLevel.mockReturnValue(level);

      service.warn('message');

      expect(warnSpy).toHaveBeenCalledTimes(logs ? 1 : 0);
      expect(errorSpy).not.toHaveBeenCalled();
      expect(infoSpy).not.toHaveBeenCalled();
      expect(debugSpy).not.toHaveBeenCalled();
    });
  });

  describe('debug', () => {
    it('should write debug output when the configured level allows it', () => {
      systemConfigurationService.getLogLevel.mockReturnValue(LogLevel.Debug);

      service.debug('details');

      expect(infoSpy).toHaveBeenCalledOnce();
      expect(infoSpy.mock.calls[0]![0]).toBe('[json-schema-renderer] details');
    });

    it('should include a correlation id when provided', () => {
      systemConfigurationService.getLogLevel.mockReturnValue(LogLevel.Debug);

      service.debug('details', 'corr-3');

      expect(infoSpy).toHaveBeenCalledOnce();
      expect(infoSpy.mock.calls[0]![0]).toBe('[json-schema-renderer] [corr-3] details');
    });

    it('should not write debug output at warn level', () => {
      systemConfigurationService.getLogLevel.mockReturnValue(LogLevel.Warn);

      service.debug('details');

      expect(infoSpy).not.toHaveBeenCalled();
    });

    test.each([
      { level: LogLevel.Error, logs: false },
      { level: LogLevel.Warn, logs: false },
      { level: LogLevel.Debug, logs: true },
      { level: LogLevel.Trace, logs: true },
    ])('should log only to console.info at level $level: $logs', ({ level, logs }) => {
      systemConfigurationService.getLogLevel.mockReturnValue(level);

      service.debug('message');

      expect(infoSpy).toHaveBeenCalledTimes(logs ? 1 : 0);
      expect(errorSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();
      expect(debugSpy).not.toHaveBeenCalled();
    });
  });

  describe('trace', () => {
    it('should write trace output when the configured level allows it', () => {
      systemConfigurationService.getLogLevel.mockReturnValue(LogLevel.Trace);

      service.trace('fine-grained');

      expect(debugSpy).toHaveBeenCalledOnce();
      expect(debugSpy.mock.calls[0]![0]).toBe('[json-schema-renderer] fine-grained');
    });

    it('should include a correlation id when provided', () => {
      systemConfigurationService.getLogLevel.mockReturnValue(LogLevel.Trace);

      service.trace('fine-grained', 'corr-4');

      expect(debugSpy).toHaveBeenCalledOnce();
      expect(debugSpy.mock.calls[0]![0]).toBe('[json-schema-renderer] [corr-4] fine-grained');
    });

    it('should not write trace output at debug level', () => {
      systemConfigurationService.getLogLevel.mockReturnValue(LogLevel.Debug);

      service.trace('fine-grained');

      expect(debugSpy).not.toHaveBeenCalled();
    });

    test.each([
      { level: LogLevel.Error, logs: false },
      { level: LogLevel.Warn, logs: false },
      { level: LogLevel.Debug, logs: false },
      { level: LogLevel.Trace, logs: true },
    ])('should log only to console.debug at level $level: $logs', ({ level, logs }) => {
      systemConfigurationService.getLogLevel.mockReturnValue(level);

      service.trace('message');

      expect(debugSpy).toHaveBeenCalledTimes(logs ? 1 : 0);
      expect(errorSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();
      expect(infoSpy).not.toHaveBeenCalled();
    });
  });
});
