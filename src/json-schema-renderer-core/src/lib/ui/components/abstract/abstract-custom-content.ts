import { computed, Directive, effect, inject, input } from '@angular/core';
import { ElementRegistryKind } from '../../../domain/constants';
import { ContentElement, JsonSchema } from '../../../domain/models';
import { SchemaApi, SystemConfigurationApi } from '../../../domain/services';

/**
 * Base class for custom content components (static elements such as headings, paragraphs, or banners that do not bind to data).
 * Content components are registered through `CUSTOM_CONTENTS_TOKENS`.
 *
 * The element options are validated against {@link optionsSchema} every time the UI element changes, and a
 * {@link SchemaValidationError} is thrown when they do not conform to it.
 *
 * Inputs:
 * - `uiElement` (required): the content element of the UI schema rendered by this component
 *
 * Properties:
 * - `optionsSchema` (public, abstract): the schema used to validate the options of the content element
 * - `schemaApi` (protected): the {@link SchemaApi} of the current form or view
 * - `systemConfigurationApi` (protected): the {@link SystemConfigurationApi} of the current form or view
 * - `languageCode` (protected): a signal of the language code from the system configuration, used to resolve translations
 */
@Directive()
export abstract class AbstractCustomContent {
  /** The content element of the UI schema rendered by this component. */
  readonly uiElement = input.required<ContentElement>();

  /** The schema used to validate the options of the content element. */
  abstract readonly optionsSchema: JsonSchema;

  protected readonly schemaApi = inject(SchemaApi);
  protected readonly systemConfigurationApi = inject(SystemConfigurationApi);

  protected readonly languageCode = computed(() => this.systemConfigurationApi.getLanguageCode());

  constructor() {
    effect(() => {
      const element = this.uiElement();
      this.schemaApi.validateElementOptions(
        ElementRegistryKind.Content,
        element.contentSelector,
        this.optionsSchema,
        element.options ?? {},
      );
    });
  }
}
