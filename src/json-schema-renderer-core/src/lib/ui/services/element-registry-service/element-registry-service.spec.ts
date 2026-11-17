import { InjectionToken, Injector, NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { JsonSchemaRendererError } from '../../../domain/models';
import {
  CUSTOM_CONTENTS_TOKENS,
  CUSTOM_FORM_CONTROLS_TOKENS,
  CUSTOM_LAYOUTS_TOKENS,
  CUSTOM_VIEW_CONTROLS_TOKENS,
} from '../../tokens';
import { ElementRegistryService } from './element-registry-service';

type RegistryMethod = 'getLayout' | 'getContent' | 'getFormControl' | 'getViewControl';

interface RegistryCase {
  method: RegistryMethod;
  token: InjectionToken<unknown>;
  selectorProperty: 'layoutSelector' | 'contentSelector' | 'controlSelector';
  kind: string;
}

const registryCases: RegistryCase[] = [
  {
    method: 'getLayout',
    token: CUSTOM_LAYOUTS_TOKENS,
    selectorProperty: 'layoutSelector',
    kind: 'layout',
  },
  {
    method: 'getContent',
    token: CUSTOM_CONTENTS_TOKENS,
    selectorProperty: 'contentSelector',
    kind: 'content',
  },
  {
    method: 'getFormControl',
    token: CUSTOM_FORM_CONTROLS_TOKENS,
    selectorProperty: 'controlSelector',
    kind: 'form control',
  },
  {
    method: 'getViewControl',
    token: CUSTOM_VIEW_CONTROLS_TOKENS,
    selectorProperty: 'controlSelector',
    kind: 'view control',
  },
];

const buildComponent = (selectorProperty: string, selector: string): object =>
  class {
    static readonly [selectorProperty] = selector;
  };

const configure = (
  token?: InjectionToken<unknown>,
  components: object[] = [],
): ElementRegistryService => {
  TestBed.configureTestingModule({
    schemas: [NO_ERRORS_SCHEMA],
    providers: token
      ? components.map((component) => ({ provide: token, useValue: component, multi: true }))
      : [],
  });

  return TestBed.inject(ElementRegistryService);
};

const resolveWith = (
  service: ElementRegistryService,
  method: RegistryMethod,
  selector: string,
): unknown => service[method](selector);

describe('ElementRegistryServiceTests', () => {
  describe.each(registryCases)('$method', ({ method, token, selectorProperty, kind }) => {
    it(`should not resolve a ${kind} registered under another kind token`, () => {
      const component = buildComponent(selectorProperty, 'other');
      const otherToken = registryCases.find((entry) => entry.token !== token)!.token;
      const service = configure(otherToken, [component]);

      expect(() => resolveWith(service, method, 'other')).toThrow(
        new JsonSchemaRendererError(`Unable to resolve ${kind} component for selector "other".`),
      );
    });

    it(`should resolve a registered ${kind} among several by selector`, () => {
      const first = buildComponent(selectorProperty, 'first');
      const second = buildComponent(selectorProperty, 'second');
      const service = configure(token, [first, second]);

      expect(resolveWith(service, method, 'second')).toBe(second);
      expect(resolveWith(service, method, 'first')).toBe(first);
    });

    it(`should throw when a ${kind} selector is not registered`, () => {
      const service = configure();

      expect(() => resolveWith(service, method, 'missing')).toThrow(
        new JsonSchemaRendererError(`Unable to resolve ${kind} component for selector "missing".`),
      );
    });

    it(`should throw when a ${kind} selector is registered more than once`, () => {
      const first = buildComponent(selectorProperty, 'dup');
      const second = buildComponent(selectorProperty, 'dup');
      const service = configure(token, [first, second]);

      expect(() => resolveWith(service, method, 'dup')).toThrow(
        new JsonSchemaRendererError(`Duplicate ${kind} registration for selector "dup".`),
      );
    });

    it(`should rebuild the ${kind} map when a selector is missing from a stale cache`, () => {
      const initial = buildComponent(selectorProperty, 'initial');
      const late = buildComponent(selectorProperty, 'late');
      const service = configure();
      const get = vi
        .spyOn(TestBed.inject(Injector), 'get')
        .mockReturnValueOnce([initial])
        .mockReturnValueOnce([initial, late]);

      const first = resolveWith(service, method, 'initial');
      const second = resolveWith(service, method, 'late');

      expect(first).toBe(initial);
      expect(second).toBe(late);
      expect(get).toHaveBeenCalledTimes(2);
      expect(get).toHaveBeenNthCalledWith(1, token, null, { optional: true });
      expect(get).toHaveBeenNthCalledWith(2, token, null, { optional: true });
    });

    it(`should not rebuild the ${kind} map on a cache hit`, () => {
      const initial = buildComponent(selectorProperty, 'initial');
      const service = configure();
      const get = vi.spyOn(TestBed.inject(Injector), 'get').mockReturnValue([initial]);

      const first = resolveWith(service, method, 'initial');
      const second = resolveWith(service, method, 'initial');

      expect(first).toBe(initial);
      expect(second).toBe(initial);
      expect(get).toHaveBeenCalledOnce();
    });

    it(`should cache the rebuilt ${kind} map after a failed lookup`, () => {
      const initial = buildComponent(selectorProperty, 'initial');
      const service = configure();
      const get = vi.spyOn(TestBed.inject(Injector), 'get').mockReturnValue([initial]);

      expect(() => resolveWith(service, method, 'missing')).toThrow(
        new JsonSchemaRendererError(`Unable to resolve ${kind} component for selector "missing".`),
      );
      expect(resolveWith(service, method, 'initial')).toBe(initial);
      expect(get).toHaveBeenCalledOnce();
    });
  });
});
