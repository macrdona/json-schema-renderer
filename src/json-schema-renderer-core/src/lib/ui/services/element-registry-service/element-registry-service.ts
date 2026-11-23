import { inject, Injectable, InjectionToken, Injector } from '@angular/core';
import { JsonSchemaRendererCoreError } from '../../../domain/models';
import {
  CUSTOM_CONTENTS_TOKENS,
  CUSTOM_FORM_CONTROLS_TOKENS,
  CUSTOM_LAYOUTS_TOKENS,
  CUSTOM_VIEW_CONTROLS_TOKENS,
  CustomContentToken,
  CustomFormControlToken,
  CustomLayoutToken,
  CustomViewControlToken,
} from '../../tokens';

const UnresolvedComponentMessage = (kind: string, selector: string): string =>
  `Unable to resolve ${kind} component for selector "${selector}".`;

/**
 * This is an app-wide service that resolves the custom element components registered through the custom element injection tokens
 * by their selector. The selector maps are built lazily and rebuilt when a selector is not found.
 */
@Injectable({ providedIn: 'root' })
export class ElementRegistryService {
  private readonly injector = inject(Injector);

  private layoutMap: Map<string, CustomLayoutToken> | null = null;
  private contentMap: Map<string, CustomContentToken> | null = null;
  private formControlMap: Map<string, CustomFormControlToken> | null = null;
  private viewControlMap: Map<string, CustomViewControlToken> | null = null;

  /**
   * Resolves the layout component registered with the given selector through `CUSTOM_LAYOUTS_TOKENS`.
   *
   * @param selector - the layout selector as declared in the UI schema
   * @returns the layout component registered with the selector
   * @throws {JsonSchemaRendererCoreError} when no layout component is registered with the selector
   */
  getLayout(selector: string): CustomLayoutToken {
    return this.resolve(
      selector,
      () => this.layoutMap,
      (map) => {
        this.layoutMap = map;
      },
      CUSTOM_LAYOUTS_TOKENS,
      (component) => component.layoutSelector,
      'layout',
    );
  }

  /**
   * Resolves the content component registered with the given selector through `CUSTOM_CONTENTS_TOKENS`.
   *
   * @param selector - the content selector as declared in the UI schema
   * @returns the content component registered with the selector
   * @throws {JsonSchemaRendererCoreError} when no content component is registered with the selector
   */
  getContent(selector: string): CustomContentToken {
    return this.resolve(
      selector,
      () => this.contentMap,
      (map) => {
        this.contentMap = map;
      },
      CUSTOM_CONTENTS_TOKENS,
      (component) => component.contentSelector,
      'content',
    );
  }

  /**
   * Resolves the form control component registered with the given selector through `CUSTOM_FORM_CONTROLS_TOKENS`.
   *
   * @param selector - the form control selector as declared in the UI schema
   * @returns the form control component registered with the selector
   * @throws {JsonSchemaRendererCoreError} when no form control component is registered with the selector
   */
  getFormControl(selector: string): CustomFormControlToken {
    return this.resolve(
      selector,
      () => this.formControlMap,
      (map) => {
        this.formControlMap = map;
      },
      CUSTOM_FORM_CONTROLS_TOKENS,
      (component) => component.controlSelector,
      'form control',
    );
  }

  /**
   * Resolves the view control component registered with the given selector through `CUSTOM_VIEW_CONTROLS_TOKENS`.
   *
   * @param selector - the view control selector as declared in the UI schema
   * @returns the view control component registered with the selector
   * @throws {JsonSchemaRendererCoreError} when no view control component is registered with the selector
   */
  getViewControl(selector: string): CustomViewControlToken {
    return this.resolve(
      selector,
      () => this.viewControlMap,
      (map) => {
        this.viewControlMap = map;
      },
      CUSTOM_VIEW_CONTROLS_TOKENS,
      (component) => component.controlSelector,
      'view control',
    );
  }

  private resolve<T>(
    selector: string,
    getMap: () => Map<string, T> | null,
    setMap: (map: Map<string, T>) => void,
    token: InjectionToken<T>,
    getSelector: (component: T) => string,
    kind: string,
  ): T {
    const existing = getMap()?.get(selector);
    if (existing !== undefined) {
      return existing;
    }

    setMap(this.buildMap(this.readTokens(token), getSelector));

    const refreshed = getMap()?.get(selector);
    if (refreshed === undefined) {
      throw new JsonSchemaRendererCoreError(UnresolvedComponentMessage(kind, selector));
    }

    return refreshed;
  }

  private readTokens<T>(token: InjectionToken<T>): readonly T[] {
    return (this.injector.get(token, null, { optional: true }) as T[] | null) ?? [];
  }

  private buildMap<T>(
    components: readonly T[],
    getSelector: (component: T) => string,
  ): Map<string, T> {
    const map = new Map<string, T>();

    for (const component of components) {
      map.set(getSelector(component), component);
    }

    return map;
  }
}
