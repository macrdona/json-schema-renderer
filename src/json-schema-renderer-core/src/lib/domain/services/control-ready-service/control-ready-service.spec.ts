import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ElementType } from '../../models';
import { ControlReadyService } from './control-ready-service';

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
      service.initialize({
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [],
      });

      await expect(firstValueFrom(service.whenAllReady())).resolves.toBeUndefined();
    });
  });

  describe('markReady', () => {
    it('should emit ready after every expected control is marked ready', async () => {
      service.initialize({
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Control,
            controlId: 'name',
            controlSelector: 'text-input',
          },
          {
            elementType: ElementType.Control,
            controlId: 'email',
            controlSelector: 'text-input',
          },
        ],
      });

      const readyPromise = firstValueFrom(service.whenAllReady());

      service.markReady('name');
      service.markReady('email');

      await expect(readyPromise).resolves.toBeUndefined();
    });

    it('should ignore unknown or duplicate control ids', async () => {
      service.initialize({
        elementType: ElementType.Control,
        controlId: 'name',
        controlSelector: 'text-input',
      });

      const readyPromise = firstValueFrom(service.whenAllReady());

      service.markReady('unknown');
      service.markReady('name');
      service.markReady('name');

      await expect(readyPromise).resolves.toBeUndefined();
    });
  });
});
