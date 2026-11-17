import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';
import { SystemConfigurationApi } from './system-configuration-api';

describe('SystemConfigurationApiTests', () => {
  let service: SystemConfigurationApi;
  let systemConfigurationService: Mocked<SystemConfigurationService>;

  beforeEach(async () => {
    systemConfigurationService = {
      getLanguageCode: vi.fn(),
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

  describe('getLanguageCode', () => {
    it('should delegate to SystemConfigurationService', () => {
      systemConfigurationService.getLanguageCode.mockReturnValue('en');

      const result = service.getLanguageCode();

      expect(result).toBe('en');
      expect(systemConfigurationService.getLanguageCode).toHaveBeenCalledOnce();
    });
  });
});
