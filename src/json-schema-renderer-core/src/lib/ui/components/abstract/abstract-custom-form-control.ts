import { AfterViewInit, computed, Directive, effect, inject, input, signal } from '@angular/core';
import {
  CustomValidationError,
  ControlElement,
  JsonSchema,
  JsonSchemaRendererError,
} from '../../../domain/models';
import {
  ControlReadyApi,
  FormDataApi,
  SchemaApi,
  SystemConfigurationApi,
} from '../../../domain/services';

const MissingControlMessage = (controlId: string): string =>
  `Control id "${controlId}" was not found as a form control or form array.`;

@Directive()
export abstract class AbstractCustomFormControl implements AfterViewInit {
  readonly uiElement = input.required<ControlElement>();

  abstract readonly optionsSchema: JsonSchema;

  protected readonly formDataApi = inject(FormDataApi);
  protected readonly controlReadyApi = inject(ControlReadyApi);
  protected readonly schemaApi = inject(SchemaApi);
  private readonly systemConfigurationApi = inject(SystemConfigurationApi);

  protected readonly languageCode = computed(() => this.systemConfigurationApi.getLanguageCode());
  protected readonly controlErrors = signal<CustomValidationError[]>([]);
  protected readonly isInvalid = computed(() => this.controlErrors().length > 0);
  protected readonly controlValue = signal<unknown>(undefined);
  private readonly controlSyncedState = signal(0);
  protected readonly controlSynced = this.controlSyncedState.asReadonly();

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

      const syncControl = (): void => {
        this.controlValue.set(this.formDataApi.getValue(controlId));
        const showErrors =
          this.formDataApi.isInvalid(controlId) && this.formDataApi.isTouched(controlId);
        this.controlErrors.set(showErrors ? this.formDataApi.getErrors(controlId) : []);
        this.controlSyncedState.update((count) => count + 1);
      };

      syncControl();

      const subscription = this.formDataApi.events(controlId).subscribe(() => {
        syncControl();
      });
      onCleanup(() => subscription.unsubscribe());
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
