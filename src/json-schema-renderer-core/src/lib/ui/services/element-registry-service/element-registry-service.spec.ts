import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { JsonSchemaRendererError } from '../../../domain/models';
import {
  CUSTOM_CONTENTS_TOKENS,
  CUSTOM_FORM_CONTROLS_TOKENS,
  CUSTOM_LAYOUTS_TOKENS,
  CUSTOM_VIEW_CONTROLS_TOKENS,
} from '../../tokens';
import { ElementRegistryService } from './element-registry-service';

class LayoutA {
  static readonly layoutSelector = 'layout-a';
}

class LayoutB {
  static readonly layoutSelector = 'layout-a';
}

class ContentA {
  static readonly contentSelector = 'content-a';
}

class ContentB {
  static readonly contentSelector = 'content-a';
}

class FormControlA {
  static readonly controlSelector = 'control-a';
}

class FormControlB {
  static readonly controlSelector = 'control-a';
}

class ViewControlA {
  static readonly controlSelector = 'control-a';
}

class ViewControlB {
  static readonly controlSelector = 'control-a';
}

describe('ElementRegistryServiceTests', () => {
  describe('getLayout', () => {
    it('should resolve a registered layout by selector', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        providers: [{ provide: CUSTOM_LAYOUTS_TOKENS, useValue: LayoutA, multi: true }],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(service.getLayout('layout-a')).toBe(LayoutA as never);
    });

    it('should throw when a layout selector is not registered', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(() => service.getLayout('missing')).toThrow(
        new JsonSchemaRendererError('Unable to resolve layout component for selector "missing".'),
      );
    });

    it('should throw when a layout selector is registered more than once', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        providers: [
          { provide: CUSTOM_LAYOUTS_TOKENS, useValue: LayoutA, multi: true },
          { provide: CUSTOM_LAYOUTS_TOKENS, useValue: LayoutB, multi: true },
        ],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(() => service.getLayout('layout-a')).toThrow(
        new JsonSchemaRendererError('Duplicate layout registration for selector "layout-a".'),
      );
    });

    it('should refresh the map when a selector is missing from a stale cache', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        providers: [{ provide: CUSTOM_LAYOUTS_TOKENS, useValue: LayoutA, multi: true }],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(() => service.getLayout('missing')).toThrow(
        new JsonSchemaRendererError('Unable to resolve layout component for selector "missing".'),
      );
      expect(service.getLayout('layout-a')).toBe(LayoutA as never);
    });
  });

  describe('getContent', () => {
    it('should resolve a registered content by selector', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        providers: [{ provide: CUSTOM_CONTENTS_TOKENS, useValue: ContentA, multi: true }],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(service.getContent('content-a')).toBe(ContentA as never);
    });

    it('should throw when a content selector is not registered', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(() => service.getContent('missing')).toThrow(
        new JsonSchemaRendererError('Unable to resolve content component for selector "missing".'),
      );
    });

    it('should throw when a content selector is registered more than once', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        providers: [
          { provide: CUSTOM_CONTENTS_TOKENS, useValue: ContentA, multi: true },
          { provide: CUSTOM_CONTENTS_TOKENS, useValue: ContentB, multi: true },
        ],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(() => service.getContent('content-a')).toThrow(
        new JsonSchemaRendererError('Duplicate content registration for selector "content-a".'),
      );
    });

    it('should refresh the map when a selector is missing from a stale cache', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        providers: [{ provide: CUSTOM_CONTENTS_TOKENS, useValue: ContentA, multi: true }],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(() => service.getContent('missing')).toThrow(
        new JsonSchemaRendererError('Unable to resolve content component for selector "missing".'),
      );
      expect(service.getContent('content-a')).toBe(ContentA as never);
    });
  });

  describe('getFormControl', () => {
    it('should resolve a registered form control by selector', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        providers: [{ provide: CUSTOM_FORM_CONTROLS_TOKENS, useValue: FormControlA, multi: true }],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(service.getFormControl('control-a')).toBe(FormControlA as never);
    });

    it('should throw when a form control selector is not registered', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(() => service.getFormControl('missing')).toThrow(
        new JsonSchemaRendererError(
          'Unable to resolve form control component for selector "missing".',
        ),
      );
    });

    it('should throw when a form control selector is registered more than once', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        providers: [
          { provide: CUSTOM_FORM_CONTROLS_TOKENS, useValue: FormControlA, multi: true },
          { provide: CUSTOM_FORM_CONTROLS_TOKENS, useValue: FormControlB, multi: true },
        ],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(() => service.getFormControl('control-a')).toThrow(
        new JsonSchemaRendererError(
          'Duplicate form control registration for selector "control-a".',
        ),
      );
    });

    it('should refresh the map when a selector is missing from a stale cache', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        providers: [{ provide: CUSTOM_FORM_CONTROLS_TOKENS, useValue: FormControlA, multi: true }],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(() => service.getFormControl('missing')).toThrow(
        new JsonSchemaRendererError(
          'Unable to resolve form control component for selector "missing".',
        ),
      );
      expect(service.getFormControl('control-a')).toBe(FormControlA as never);
    });
  });

  describe('getViewControl', () => {
    it('should resolve a registered view control by selector', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        providers: [{ provide: CUSTOM_VIEW_CONTROLS_TOKENS, useValue: ViewControlA, multi: true }],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(service.getViewControl('control-a')).toBe(ViewControlA as never);
    });

    it('should throw when a view control selector is not registered', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(() => service.getViewControl('missing')).toThrow(
        new JsonSchemaRendererError(
          'Unable to resolve view control component for selector "missing".',
        ),
      );
    });

    it('should throw when a view control selector is registered more than once', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        providers: [
          { provide: CUSTOM_VIEW_CONTROLS_TOKENS, useValue: ViewControlA, multi: true },
          { provide: CUSTOM_VIEW_CONTROLS_TOKENS, useValue: ViewControlB, multi: true },
        ],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(() => service.getViewControl('control-a')).toThrow(
        new JsonSchemaRendererError(
          'Duplicate view control registration for selector "control-a".',
        ),
      );
    });

    it('should refresh the map when a selector is missing from a stale cache', () => {
      TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        providers: [{ provide: CUSTOM_VIEW_CONTROLS_TOKENS, useValue: ViewControlA, multi: true }],
      });

      const service = TestBed.inject(ElementRegistryService);

      expect(() => service.getViewControl('missing')).toThrow(
        new JsonSchemaRendererError(
          'Unable to resolve view control component for selector "missing".',
        ),
      );
      expect(service.getViewControl('control-a')).toBe(ViewControlA as never);
    });
  });
});
