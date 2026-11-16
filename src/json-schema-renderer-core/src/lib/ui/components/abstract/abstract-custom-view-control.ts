import { AfterViewInit, Directive, effect, inject, input } from '@angular/core';
import { ControlElement, JsonSchema } from '../../../domain/models';
import { ControlReadyApi, SchemaApi, ViewDataApi } from '../../../domain/services';

@Directive()
export abstract class AbstractCustomViewControl implements AfterViewInit {
  readonly uiElement = input.required<ControlElement>();

  abstract readonly optionsSchema: JsonSchema;

  readonly viewDataApi = inject(ViewDataApi);

  private readonly schemaApi = inject(SchemaApi);
  protected readonly controlReadyApi = inject(ControlReadyApi);

  constructor() {
    effect(() => {
      const element = this.uiElement();
      if (!this.hasOptions(element.options)) {
        return;
      }

      this.schemaApi.validateElementOptions(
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
