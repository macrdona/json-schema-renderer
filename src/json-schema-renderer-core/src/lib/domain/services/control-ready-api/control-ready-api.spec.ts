import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { ControlReadyService } from '../control-ready-service/control-ready-service';
import { ControlReadyApi } from './control-ready-api';

describe('ControlReadyApiTests', () => {
  let service: ControlReadyApi;
  let controlReadyService: Mocked<ControlReadyService>;

  beforeEach(async () => {
    controlReadyService = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [ControlReadyApi, { provide: ControlReadyService, useValue: controlReadyService }],
    }).compileComponents();

    service = TestBed.inject(ControlReadyApi);
  });

  describe('markReady', () => {
    it('should delegate to ControlReadyService', () => {
      service.markReady('name');

      expect(controlReadyService.markReady).toHaveBeenCalledWith('name');
    });
  });
});
