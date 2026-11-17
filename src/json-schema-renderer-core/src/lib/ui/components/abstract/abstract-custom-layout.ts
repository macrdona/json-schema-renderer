import { computed, Directive, effect, inject, input } from '@angular/core';
import { JsonSchema, LayoutElement } from '../../../domain/models';
import { SchemaApi, SystemConfigurationApi } from '../../../domain/services';

@Directive()
export abstract class AbstractCustomLayout {
  readonly uiElement = input.required<LayoutElement>();

  abstract readonly optionsSchema: JsonSchema;

  protected readonly schemaApi = inject(SchemaApi);
  private readonly systemConfigurationApi = inject(SystemConfigurationApi);

  protected readonly languageCode = computed(() => this.systemConfigurationApi.getLanguageCode());

  constructor() {
    effect(() => {
      const element = this.uiElement();
      if (!this.hasOptions(element.options)) {
        return;
      }

      this.schemaApi.validateElementOptions(
        element.layoutSelector,
        this.optionsSchema,
        element.options,
      );
    });
  }

  private hasOptions(
    options: Record<string, unknown> | null | undefined,
  ): options is Record<string, unknown> {
    return options != null && Object.keys(options).length > 0;
  }
}
