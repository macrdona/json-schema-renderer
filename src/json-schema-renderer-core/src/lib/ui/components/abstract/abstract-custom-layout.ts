import { Directive, effect, inject, input } from '@angular/core';
import { JsonSchema, LayoutElement } from '../../../domain/models';
import { SchemaService } from '../../../domain/services';

@Directive()
export abstract class AbstractCustomLayout {
  readonly uiElement = input.required<LayoutElement>();

  abstract readonly optionsSchema: JsonSchema;

  private readonly schemaService = inject(SchemaService);

  constructor() {
    effect(() => {
      const element = this.uiElement();
      if (!this.hasOptions(element.options)) {
        return;
      }

      this.schemaService.validateElementOptions(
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
