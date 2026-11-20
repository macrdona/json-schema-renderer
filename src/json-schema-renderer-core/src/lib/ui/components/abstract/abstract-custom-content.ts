import { computed, Directive, effect, inject, input } from '@angular/core';
import { ElementRegistryKind } from '../../../domain/constants';
import { ContentElement, JsonSchema } from '../../../domain/models';
import { SchemaApi, SystemConfigurationApi } from '../../../domain/services';

@Directive()
export abstract class AbstractCustomContent {
  readonly uiElement = input.required<ContentElement>();

  abstract readonly optionsSchema: JsonSchema;

  protected readonly schemaApi = inject(SchemaApi);
  private readonly systemConfigurationApi = inject(SystemConfigurationApi);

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
