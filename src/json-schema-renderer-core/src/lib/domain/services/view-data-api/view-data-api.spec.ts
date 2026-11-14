import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { ViewDataService } from '../view-data-service/view-data-service';
import { ViewDataApi } from './view-data-api';

describe('ViewDataApiTests', () => {
  let service: ViewDataApi;
  let viewDataService: Mocked<ViewDataService>;

  beforeEach(async () => {
    viewDataService = {
      getValue: vi.fn(),
    } as unknown as Mocked<ViewDataService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [ViewDataApi, { provide: ViewDataService, useValue: viewDataService }],
    }).compileComponents();

    service = TestBed.inject(ViewDataApi);
  });

  describe('getValue', () => {
    it('should delegate to ViewDataService', () => {
      viewDataService.getValue.mockReturnValue('Ada');

      expect(service.getValue('name')).toBe('Ada');
      expect(viewDataService.getValue).toHaveBeenCalledWith('name');
    });
  });
});
