import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ElementChangeEvent } from '@macrdona/json-schema-renderer-core';
import { ElementChange } from '../../../constants';
import { ElementChangeStateEntry } from '../../models';
import { ElementChangeStateService } from './element-change-state-service';

describe('ElementChangeStateServiceTests', () => {
  let service: ElementChangeStateService;

  const event = (
    overrides: Partial<ElementChangeEvent> &
      Pick<ElementChangeEvent, 'bindingId' | 'change' | 'conditionMet'>,
  ): ElementChangeEvent => ({
    controlId: 'hoursPerWeek',
    watchedField: 'employmentType',
    correlationId: 'corr-1',
    ...overrides,
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [ElementChangeStateService],
    }).compileComponents();

    service = TestBed.inject(ElementChangeStateService);
  });

  describe('apply', () => {
    it('should add an entry when the condition is met', () => {
      const result = service.apply(
        [],
        event({ bindingId: 1, change: ElementChange.Hidden, conditionMet: true }),
      );

      expect(result).toEqual([{ bindingId: 1, change: ElementChange.Hidden }]);
    });

    it('should replace the entry for the same bindingId when the condition is met again', () => {
      const current: readonly ElementChangeStateEntry[] = [
        { bindingId: 1, change: ElementChange.Hidden },
      ];

      const result = service.apply(
        current,
        event({ bindingId: 1, change: ElementChange.Hidden, conditionMet: true }),
      );

      expect(result).toEqual([{ bindingId: 1, change: ElementChange.Hidden }]);
    });

    it('should keep multiple entries of the same change for different bindingIds', () => {
      const current: readonly ElementChangeStateEntry[] = [
        { bindingId: 1, change: ElementChange.Hidden },
      ];

      const result = service.apply(
        current,
        event({ bindingId: 2, change: ElementChange.Hidden, conditionMet: true }),
      );

      expect(result).toEqual([
        { bindingId: 1, change: ElementChange.Hidden },
        { bindingId: 2, change: ElementChange.Hidden },
      ]);
    });

    it('should keep entries of different changes', () => {
      const current: readonly ElementChangeStateEntry[] = [
        { bindingId: 1, change: ElementChange.Hidden },
      ];

      const result = service.apply(
        current,
        event({ bindingId: 2, change: ElementChange.Disabled, conditionMet: true }),
      );

      expect(result).toEqual([
        { bindingId: 1, change: ElementChange.Hidden },
        { bindingId: 2, change: ElementChange.Disabled },
      ]);
    });

    it('should remove only the entry with the same bindingId when the condition is not met', () => {
      const current: readonly ElementChangeStateEntry[] = [
        { bindingId: 1, change: ElementChange.Hidden },
        { bindingId: 2, change: ElementChange.Hidden },
      ];

      const result = service.apply(
        current,
        event({ bindingId: 1, change: ElementChange.Hidden, conditionMet: false }),
      );

      expect(result).toEqual([{ bindingId: 2, change: ElementChange.Hidden }]);
    });

    it('should keep a disabled entry when a hidden change is cleared', () => {
      const current: readonly ElementChangeStateEntry[] = [
        { bindingId: 1, change: ElementChange.Hidden },
        { bindingId: 5, change: ElementChange.Disabled },
      ];

      const result = service.apply(
        current,
        event({ bindingId: 1, change: ElementChange.Hidden, conditionMet: false }),
      );

      expect(result).toEqual([{ bindingId: 5, change: ElementChange.Disabled }]);
    });

    it('should not remove an entry when a different bindingId condition is not met', () => {
      const current: readonly ElementChangeStateEntry[] = [
        { bindingId: 1, change: ElementChange.Hidden },
      ];

      const result = service.apply(
        current,
        event({ bindingId: 2, change: ElementChange.Hidden, conditionMet: false }),
      );

      expect(result).toEqual([{ bindingId: 1, change: ElementChange.Hidden }]);
    });

    it('should return an empty array when the last entry is removed', () => {
      const current: readonly ElementChangeStateEntry[] = [
        { bindingId: 1, change: ElementChange.Hidden },
      ];

      const result = service.apply(
        current,
        event({ bindingId: 1, change: ElementChange.Hidden, conditionMet: false }),
      );

      expect(result).toEqual([]);
    });
  });

  describe('has', () => {
    const entries: readonly ElementChangeStateEntry[] = [
      { bindingId: 1, change: ElementChange.Hidden },
      { bindingId: 2, change: ElementChange.Hidden },
      { bindingId: 3, change: ElementChange.ValueChanged },
      { bindingId: 5, change: ElementChange.Disabled },
    ];

    test.each([
      { change: ElementChange.Hidden, expected: true },
      { change: ElementChange.Disabled, expected: true },
      { change: ElementChange.ValueChanged, expected: true },
      { change: 'unknown', expected: false },
    ])('should return $expected when looking for $change', ({ change, expected }) => {
      expect(service.has(entries, change)).toBe(expected);
    });

    it('should return false when there are no entries', () => {
      expect(service.has([], ElementChange.Hidden)).toBe(false);
    });
  });

  describe('emit', () => {
    it('should publish the instance id, element id and entries', () => {
      const entries: readonly ElementChangeStateEntry[] = [
        { bindingId: 1, change: ElementChange.Hidden },
      ];
      const received: unknown[] = [];
      service.changes().subscribe((state) => received.push(state));

      service.emit('instance-1', 'name', entries);

      expect(received).toEqual([{ instanceId: 'instance-1', elementId: 'name', entries }]);
    });
  });

  describe('changes', () => {
    it('should not replay a previously emitted state to a late subscriber', () => {
      service.emit('instance-1', 'name', [{ bindingId: 1, change: ElementChange.Hidden }]);

      const received: unknown[] = [];
      service.changes().subscribe((state) => received.push(state));

      expect(received).toEqual([]);
    });
  });
});
