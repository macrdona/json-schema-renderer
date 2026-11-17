import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { ElementType, JsonSchemaRendererError, UiSchema } from '../../models';
import { ControlReadyService } from './control-ready-service';

const control = (controlId: string): UiSchema => ({
  elementType: ElementType.Control,
  controlId,
  controlSelector: 'text-input',
});

const layout = (elements: UiSchema[]): UiSchema => ({
  elementType: ElementType.Layout,
  layoutSelector: 'column-layout',
  elements,
});

describe('ControlReadyServiceTests', () => {
  let service: ControlReadyService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [ControlReadyService],
    });
    service = TestBed.inject(ControlReadyService);
  });

  describe('initialize', () => {
    it('should emit ready immediately when the ui schema has no controls', async () => {
      service.initialize(layout([]));

      await expect(firstValueFrom(service.whenAllReady())).resolves.toBeUndefined();
    });

    it('should throw when initialized again', () => {
      service.initialize(layout([control('name')]));

      expect(() => service.initialize(layout([control('email')]))).toThrow(
        new JsonSchemaRendererError('Control ready tracking has already been initialized.'),
      );
    });

    it('should collect controls from nested layouts', () => {
      const emissions: unknown[] = [];
      service.initialize(
        layout([control('name'), layout([control('email'), layout([control('phone')])])]),
      );
      service.whenAllReady().subscribe((value) => emissions.push(value));

      service.markReady('name');
      service.markReady('email');
      const emittedBeforeLast = emissions.length;
      service.markReady('phone');

      expect(emittedBeforeLast).toBe(0);
      expect(emissions).toEqual([undefined]);
    });

    it('should skip elements that are neither controls nor layouts', () => {
      const emissions: unknown[] = [];
      const nonControl = { elementType: 'other' } as unknown as UiSchema;
      service.initialize(layout([nonControl, control('name')]));
      service.whenAllReady().subscribe((value) => emissions.push(value));

      service.markReady('name');

      expect(emissions).toEqual([undefined]);
    });

    it('should emit ready immediately when the root element is neither control nor layout', () => {
      const emissions: unknown[] = [];
      service.initialize({ elementType: 'other' } as unknown as UiSchema);

      service.whenAllReady().subscribe((value) => emissions.push(value));

      expect(emissions).toEqual([undefined]);
    });

    it('should collapse duplicate control ids into a single expected control', () => {
      const emissions: unknown[] = [];
      service.initialize(layout([control('name'), control('name')]));
      service.whenAllReady().subscribe((value) => emissions.push(value));

      service.markReady('name');

      expect(emissions).toEqual([undefined]);
    });
  });

  describe('markReady', () => {
    it('should emit ready after every expected control is marked ready', async () => {
      service.initialize(layout([control('name'), control('email')]));
      const readyPromise = firstValueFrom(service.whenAllReady());

      service.markReady('name');
      service.markReady('email');

      await expect(readyPromise).resolves.toBeUndefined();
    });

    it('should not emit until every expected control is ready', () => {
      const emissions: unknown[] = [];
      service.initialize(layout([control('name'), control('email')]));
      service.whenAllReady().subscribe((value) => emissions.push(value));

      service.markReady('name');

      expect(emissions).toEqual([]);
    });

    it('should ignore unknown control ids', () => {
      const emissions: unknown[] = [];
      service.initialize(control('name'));
      service.whenAllReady().subscribe((value) => emissions.push(value));

      service.markReady('unknown');
      const emittedAfterUnknown = emissions.length;
      service.markReady('name');

      expect(emittedAfterUnknown).toBe(0);
      expect(emissions).toEqual([undefined]);
    });

    it('should ignore duplicate control ids', () => {
      const emissions: unknown[] = [];
      service.initialize(layout([control('name'), control('email')]));
      service.whenAllReady().subscribe((value) => emissions.push(value));

      service.markReady('name');
      service.markReady('name');
      const emittedAfterDuplicate = emissions.length;
      service.markReady('email');

      expect(emittedAfterDuplicate).toBe(0);
      expect(emissions).toEqual([undefined]);
    });
  });

  describe('whenAllReady', () => {
    it('should not emit before all controls are ready', () => {
      const next = vi.fn();
      service.initialize(layout([control('name'), control('email')]));

      service.whenAllReady().subscribe(next);
      service.markReady('name');

      expect(next).not.toHaveBeenCalled();
    });

    it('should emit once and complete', () => {
      const next = vi.fn();
      const complete = vi.fn();
      service.initialize(layout([control('name')]));
      service.whenAllReady().subscribe({ next, complete });

      service.markReady('name');

      expect(next).toHaveBeenCalledTimes(1);
      expect(complete).toHaveBeenCalledTimes(1);
    });

    it('should emit to a late subscriber after all controls are ready', async () => {
      service.initialize(layout([control('name')]));
      service.markReady('name');

      await expect(firstValueFrom(service.whenAllReady())).resolves.toBeUndefined();
    });
  });
});
