import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { ElementChangeService } from '../element-change-service/element-change-service';
import { ElementChangeApi } from './element-change-api';

describe('ElementChangeApiTests', () => {
  let service: ElementChangeApi;
  let elementChangeService: Mocked<ElementChangeService>;

  beforeEach(async () => {
    elementChangeService = {
      emit: vi.fn(),
      changes: vi.fn(),
    } as unknown as Mocked<ElementChangeService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        ElementChangeApi,
        { provide: ElementChangeService, useValue: elementChangeService },
      ],
    }).compileComponents();

    service = TestBed.inject(ElementChangeApi);
  });

  describe('changes', () => {
    it('should delegate to ElementChangeService', () => {
      const changes = of({
        controlId: 'hoursPerWeek',
        watchedField: null,
        conditionMet: true,
        change: 'hidden',
        correlationId: 'corr-1',
        bindingId: 1,
      });
      elementChangeService.changes.mockReturnValue(changes);

      expect(service.changes()).toBe(changes);
      expect(elementChangeService.changes).toHaveBeenCalledOnce();
    });
  });
});
