import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LogLevel } from '../../constants';
import { JsonSchemaRendererError, RenderType, SystemConfiguration } from '../../models';
import { SystemConfigurationService } from './system-configuration-service';

describe('SystemConfigurationServiceTests', () => {
  let service: SystemConfigurationService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [SystemConfigurationService],
    }).compileComponents();

    service = TestBed.inject(SystemConfigurationService);
  });

  describe('getInstanceId', () => {
    it('should return a stable uuid for the service instance', () => {
      const first = service.getInstanceId();
      const second = service.getInstanceId();

      expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
      expect(second).toBe(first);
    });
  });

  describe('initialize', () => {
    it('should apply defaults for missing optional values', () => {
      service.initialize({ languageCode: 'en' }, RenderType.Form);

      expect(service.getLogLevel()).toBe(LogLevel.Warn);
      expect(service.getEnableFormDataValidation()).toBe(false);
      expect(service.getEnableFormDataCleanup()).toBe(true);
      expect(service.getLanguageCode()).toBe('en');
      expect(service.getRenderType()).toBe(RenderType.Form);
    });

    it('should apply defaults for null optional values', () => {
      const configuration = {
        languageCode: 'en-US',
        logLevel: null,
        enableFormDataValidation: null,
        enableFormDataCleanup: null,
      } as unknown as Partial<SystemConfiguration>;

      service.initialize(configuration, RenderType.View);

      expect(service.getLogLevel()).toBe(LogLevel.Warn);
      expect(service.getEnableFormDataValidation()).toBe(false);
      expect(service.getEnableFormDataCleanup()).toBe(true);
      expect(service.getRenderType()).toBe(RenderType.View);
    });

    it('should keep provided optional values', () => {
      service.initialize(
        {
          languageCode: 'fr',
          logLevel: LogLevel.Debug,
          enableFormDataValidation: true,
          enableFormDataCleanup: false,
        },
        RenderType.Form,
      );

      expect(service.getLogLevel()).toBe(LogLevel.Debug);
      expect(service.getEnableFormDataValidation()).toBe(true);
      expect(service.getEnableFormDataCleanup()).toBe(false);
      expect(service.getLanguageCode()).toBe('fr');
    });

    test.each([
      { languageCode: '' },
      { languageCode: 'EN' },
      { languageCode: 'e' },
      { languageCode: 'en_us' },
    ])('should reject invalid languageCode $languageCode', ({ languageCode }) => {
      expect(() => service.initialize({ languageCode }, RenderType.Form)).toThrow(
        new JsonSchemaRendererError(`Invalid languageCode "${languageCode}".`),
      );
    });

    it('should reject an invalid logLevel after defaults', () => {
      expect(() =>
        service.initialize(
          {
            languageCode: 'en',
            logLevel: 'Verbose' as LogLevel,
          },
          RenderType.Form,
        ),
      ).toThrow(new JsonSchemaRendererError('Invalid logLevel "Verbose".'));
    });
  });

  describe('getLogLevel', () => {
    it('should throw when configuration is not initialized', () => {
      expect(() => service.getLogLevel()).toThrow(
        new JsonSchemaRendererError('System configuration has not been initialized.'),
      );
    });
  });

  describe('getLanguageCode', () => {
    it('should throw when configuration is not initialized', () => {
      expect(() => service.getLanguageCode()).toThrow(
        new JsonSchemaRendererError('System configuration has not been initialized.'),
      );
    });
  });

  describe('getEnableFormDataValidation', () => {
    it('should throw when configuration is not initialized', () => {
      expect(() => service.getEnableFormDataValidation()).toThrow(
        new JsonSchemaRendererError('System configuration has not been initialized.'),
      );
    });
  });

  describe('getEnableFormDataCleanup', () => {
    it('should throw when configuration is not initialized', () => {
      expect(() => service.getEnableFormDataCleanup()).toThrow(
        new JsonSchemaRendererError('System configuration has not been initialized.'),
      );
    });
  });

  describe('getRenderType', () => {
    it('should throw when configuration is not initialized', () => {
      expect(() => service.getRenderType()).toThrow(
        new JsonSchemaRendererError('System configuration has not been initialized.'),
      );
    });
  });
});
