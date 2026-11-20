import { AfterViewInit, computed, Directive, effect, inject, input } from '@angular/core';
import { ElementRegistryKind } from '../../../domain/constants';
import { ControlElement, JsonSchema } from '../../../domain/models';
import {
  ControlReadyApi,
  SchemaApi,
  SystemConfigurationApi,
  ViewDataApi,
} from '../../../domain/services';

@Directive()
export abstract class AbstractCustomViewControl implements AfterViewInit {
  readonly uiElement = input.required<ControlElement>();

  abstract readonly optionsSchema: JsonSchema;

  protected readonly viewDataApi = inject(ViewDataApi);
  protected readonly schemaApi = inject(SchemaApi);
  protected readonly controlReadyApi = inject(ControlReadyApi);
  private readonly systemConfigurationApi = inject(SystemConfigurationApi);

  protected readonly languageCode = computed(() => this.systemConfigurationApi.getLanguageCode());

  constructor() {
    effect(() => {
      const element = this.uiElement();
      if (!this.hasOptions(element.options)) {
        return;
      }

      this.schemaApi.validateElementOptions(
        ElementRegistryKind.ViewControl,
        element.controlSelector,
        this.optionsSchema,
        element.options,
      );
    });
  }

  ngAfterViewInit(): void {
    this.controlReadyApi.markReady(this.uiElement().controlId);
  }

  private hasOptions(
    options: Record<string, unknown> | null | undefined,
  ): options is Record<string, unknown> {
    return options != null && Object.keys(options).length > 0;
  }
}
