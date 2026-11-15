import { AfterViewInit, Directive, effect, inject, input } from '@angular/core';
import { ControlElement, JsonSchema, JsonSchemaRendererError } from '../../../domain/models';
import { ControlReadyService, FormDataApi, SchemaService } from '../../../domain/services';

const MissingControlMessage = (controlId: string): string =>
  `Control id "${controlId}" was not found as a form control or form array.`;

@Directive()
export abstract class AbstractCustomFormControl implements AfterViewInit {
  readonly uiElement = input.required<ControlElement>();

  abstract readonly optionsSchema: JsonSchema;

  readonly formDataApi = inject(FormDataApi);
  protected readonly controlReadyService = inject(ControlReadyService);

  private readonly schemaService = inject(SchemaService);

  constructor() {
    effect(() => {
      const element = this.uiElement();
      if (!this.hasOptions(element.options)) {
        return;
      }

      this.schemaService.validateElementOptions(
        element.controlSelector,
        this.optionsSchema,
        element.options,
      );
    });

    effect(() => {
      const controlId = this.uiElement().controlId;
      if (!this.formDataApi.hasControl(controlId)) {
        throw new JsonSchemaRendererError(MissingControlMessage(controlId));
      }
    });
  }

  ngAfterViewInit(): void {
    this.controlReadyService.markReady(this.uiElement().controlId);
  }

  private hasOptions(
    options: Record<string, unknown> | null | undefined,
  ): options is Record<string, unknown> {
    return options != null && Object.keys(options).length > 0;
  }
}
