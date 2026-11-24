import { computed, Directive, effect, inject, input } from '@angular/core';
import { ElementRegistryKind } from '../../../domain/constants';
import { JsonSchema, LayoutElement } from '../../../domain/models';
import { SchemaApi, SystemConfigurationApi } from '../../../domain/services';

/**
 * Base class for custom layout components (elements that arrange their child elements, such as rows or columns).
 * Layout components are registered through `CUSTOM_LAYOUTS_TOKENS`, and are expected to render each child element with
 * {@link UiElementMap}.
 *
 * When the layout element declares options, they are validated against {@link optionsSchema} every time the UI element changes,
 * and a {@link SchemaValidationError} is thrown when they do not conform to it.
 *
 * Inputs:
 * - `uiElement` (required): the layout element of the UI schema rendered by this component, including its child `elements`
 *
 * Properties:
 * - `optionsSchema` (public, abstract): the schema used to validate the options of the layout element
 * - `schemaApi` (protected): the {@link SchemaApi} of the current form or view
 * - `systemConfigurationApi` (protected): the {@link SystemConfigurationApi} of the current form or view
 * - `languageCode` (protected): a signal of the language code from the system configuration, used to resolve translations
 */
@Directive()
export abstract class AbstractCustomLayout {
  /** The layout element of the UI schema rendered by this component. */
  readonly uiElement = input.required<LayoutElement>();

  /** The schema used to validate the options of the layout element. */
  abstract readonly optionsSchema: JsonSchema;

  protected readonly schemaApi = inject(SchemaApi);
  protected readonly systemConfigurationApi = inject(SystemConfigurationApi);

  protected readonly languageCode = computed(() => this.systemConfigurationApi.getLanguageCode());

  constructor() {
    effect(() => {
      const element = this.uiElement();
      if (!this.#hasOptions(element.options)) {
        return;
      }

      this.schemaApi.validateElementOptions(
        ElementRegistryKind.Layout,
        element.layoutSelector,
        this.optionsSchema,
        element.options,
      );
    });
  }

  #hasOptions(
    options: Record<string, unknown> | null | undefined,
  ): options is Record<string, unknown> {
    return options != null && Object.keys(options).length > 0;
  }
}
