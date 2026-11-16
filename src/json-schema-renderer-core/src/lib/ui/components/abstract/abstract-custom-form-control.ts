import { AfterViewInit, computed, Directive, effect, inject, input, signal } from '@angular/core';
import { type FormControlStatus } from '@angular/forms';
import { FormControlStatuses } from '../../../domain/constants';
import {
  CustomValidationError,
  ControlElement,
  JsonSchema,
  JsonSchemaRendererError,
} from '../../../domain/models';
import { ControlReadyService, FormDataApi, SchemaApi } from '../../../domain/services';

const MissingControlMessage = (controlId: string): string =>
  `Control id "${controlId}" was not found as a form control or form array.`;

@Directive()
export abstract class AbstractCustomFormControl implements AfterViewInit {
  readonly uiElement = input.required<ControlElement>();

  abstract readonly optionsSchema: JsonSchema;

  readonly formDataApi = inject(FormDataApi);
  protected readonly controlReadyService = inject(ControlReadyService);

  private readonly schemaApi = inject(SchemaApi);
  protected readonly controlErrors = signal<CustomValidationError[]>([]);
  protected readonly isInvalid = computed(() => this.controlErrors().length > 0);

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

    effect(() => {
      const controlId = this.uiElement().controlId;
      if (!this.formDataApi.hasControl(controlId)) {
        throw new JsonSchemaRendererError(MissingControlMessage(controlId));
      }
    });

    effect((onCleanup) => {
      const controlId = this.uiElement().controlId;
      if (!this.formDataApi.hasControl(controlId)) {
        return;
      }

      const syncErrors = (status: FormControlStatus): void => {
        this.controlErrors.set(
          status === FormControlStatuses.Invalid ? this.formDataApi.getErrors(controlId) : [],
        );
      };

      const control = this.formDataApi.getForm().get(controlId);
      if (control !== null) {
        syncErrors(control.status);
      }

      const subscription = this.formDataApi.statusChanges(controlId).subscribe(syncErrors);
      onCleanup(() => subscription.unsubscribe());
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
