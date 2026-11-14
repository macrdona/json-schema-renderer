import { Directive, effect, inject, input } from '@angular/core';
import { ContentElement, JsonSchema } from '../../../domain/models';
import { SchemaService } from '../../../domain/services';

@Directive()
export abstract class AbstractCustomContent {
  readonly uiElement = input.required<ContentElement>();

  abstract readonly optionsSchema: JsonSchema;

  private readonly schemaService = inject(SchemaService);

  constructor() {
    effect(() => {
      const element = this.uiElement();
      if (!this.hasOptions(element.options)) {
        return;
      }

      this.schemaService.validateElementOptions(
        element.contentSelector,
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
