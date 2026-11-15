import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ElementChangeService } from './element-change-service';

describe('ElementChangeServiceTests', () => {
  let service: ElementChangeService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [ElementChangeService],
    }).compileComponents();

    service = TestBed.inject(ElementChangeService);
  });

  describe('emit', () => {
    it('should publish the event to listeners', async () => {
      const event = {
        controlId: 'hoursPerWeek',
        watchedField: null,
        conditionMet: true,
        change: 'hidden',
        correlationId: 'corr-1',
        bindingId: 1,
      };
      const resultPromise = firstValueFrom(service.changes());

      service.emit(event);

      await expect(resultPromise).resolves.toEqual(event);
    });
  });

  describe('changes', () => {
    it('should return an observable of emitted events', async () => {
      const event = {
        controlId: 'hoursPerWeek',
        watchedField: 'employmentType',
        conditionMet: false,
        change: 'disabled',
        correlationId: 'corr-2',
        bindingId: 2,
      };
      const resultPromise = firstValueFrom(service.changes());

      service.emit(event);

      await expect(resultPromise).resolves.toEqual(event);
    });
  });
});
