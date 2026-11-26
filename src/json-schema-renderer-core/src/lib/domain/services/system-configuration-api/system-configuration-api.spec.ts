import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { LogLevel } from '../../constants';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';
import { SystemConfigurationApi } from './system-configuration-api';

describe('SystemConfigurationApiTests', () => {
  let service: SystemConfigurationApi;
  let systemConfigurationService: Mocked<SystemConfigurationService>;

  beforeEach(async () => {
    systemConfigurationService = {
      getInstanceId: vi.fn(),
      getLanguageCode: vi.fn(),
      getLogLevel: vi.fn(),
    } as unknown as Mocked<SystemConfigurationService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        SystemConfigurationApi,
        { provide: SystemConfigurationService, useValue: systemConfigurationService },
      ],
    }).compileComponents();

    service = TestBed.inject(SystemConfigurationApi);
  });

  describe('getInstanceId', () => {
    it('should delegate to SystemConfigurationService', () => {
      systemConfigurationService.getInstanceId.mockReturnValue('instance-1');

      const result = service.getInstanceId();

      expect(result).toBe('instance-1');
      expect(systemConfigurationService.getInstanceId).toHaveBeenCalledOnce();
    });
  });

  describe('getLanguageCode', () => {
    it('should delegate to SystemConfigurationService', () => {
      systemConfigurationService.getLanguageCode.mockReturnValue('en');

      const result = service.getLanguageCode();

      expect(result).toBe('en');
      expect(systemConfigurationService.getLanguageCode).toHaveBeenCalledOnce();
    });
  });

  describe('getLogLevel', () => {
    it('should delegate to SystemConfigurationService', () => {
      systemConfigurationService.getLogLevel.mockReturnValue(LogLevel.Debug);

      const result = service.getLogLevel();

      expect(result).toBe(LogLevel.Debug);
      expect(systemConfigurationService.getLogLevel).toHaveBeenCalledOnce();
    });
  });
});
