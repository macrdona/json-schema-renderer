import { AfterViewInit, computed, Directive, effect, inject, input } from '@angular/core';
import { ElementRegistryKind } from '../../../domain/constants';
import { ControlElement, JsonSchema } from '../../../domain/models';
import {
  ControlReadyApi,
  SchemaApi,
  SystemConfigurationApi,
  ViewDataApi,
} from '../../../domain/services';

/**
 * Base class for custom view controls (read-only elements that display a property of the view data).
 * View controls are registered through `CUSTOM_VIEW_CONTROLS_TOKENS`, and read their data through {@link ViewDataApi}.
 *
 * The element options are validated against {@link optionsSchema} every time the UI element changes, and a
 * {@link SchemaValidationError} is thrown when they do not conform to it.
 *
 * Inputs:
 * - `uiElement` (required): the control element of the UI schema rendered by this component
 *
 * Properties:
 * - `optionsSchema` (public, abstract): the schema used to validate the options of the control element
 * - `viewDataApi` (protected): the {@link ViewDataApi} used to read the view data
 * - `schemaApi` (protected): the {@link SchemaApi} of the current form or view
 * - `controlReadyApi` (protected): the {@link ControlReadyApi} used to mark the control as ready
 * - `systemConfigurationApi` (protected): the {@link SystemConfigurationApi} of the current form or view
 * - `languageCode` (protected): a signal of the language code from the system configuration, used to resolve translations
 *
 * Methods:
 * - `ngAfterViewInit()` (public): marks the control as ready
 */
@Directive()
export abstract class AbstractCustomViewControl implements AfterViewInit {
  /** The control element of the UI schema rendered by this component. */
  readonly uiElement = input.required<ControlElement>();

  /** The schema used to validate the options of the control element. */
  abstract readonly optionsSchema: JsonSchema;

  protected readonly viewDataApi = inject(ViewDataApi);
  protected readonly schemaApi = inject(SchemaApi);
  protected readonly controlReadyApi = inject(ControlReadyApi);
  protected readonly systemConfigurationApi = inject(SystemConfigurationApi);

  protected readonly languageCode = computed(() => this.systemConfigurationApi.getLanguageCode());

  constructor() {
    effect(() => {
      const element = this.uiElement();
      this.schemaApi.validateElementOptions(
        ElementRegistryKind.ViewControl,
        element.controlSelector,
        this.optionsSchema,
        element.options ?? {},
      );
    });
  }

  /**
   * Marks the control as ready once its view has been initialized. Subclasses overriding this method must call `super.ngAfterViewInit()`,
   * otherwise the view never emits its ready event.
   *
   * @see ControlReadyApi
   */
  ngAfterViewInit(): void {
    this.controlReadyApi.markReady(this.uiElement().controlId);
  }
}
