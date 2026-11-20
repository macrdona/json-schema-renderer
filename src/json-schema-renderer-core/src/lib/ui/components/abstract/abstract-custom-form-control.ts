import { AfterViewInit, computed, Directive, effect, inject, input, signal } from '@angular/core';
import { ElementRegistryKind, FormControlEventType } from '../../../domain/constants';
import {
  CustomValidationError,
  ControlElement,
  FormControlEvent,
  JsonSchema,
  JsonSchemaRendererError,
} from '../../../domain/models';
import {
  ControlReadyApi,
  FormDataApi,
  LoggerService,
  SchemaApi,
  SystemConfigurationApi,
} from '../../../domain/services';

const MissingControlMessage = (controlId: string): string =>
  `Control id "${controlId}" was not found as a form control or form array.`;
const ControlEventHandledMessage = (controlId: string, eventType: FormControlEventType): string =>
  `Control "${controlId}" handled ${eventType}.`;

@Directive()
export abstract class AbstractCustomFormControl implements AfterViewInit {
  readonly uiElement = input.required<ControlElement>();

  abstract readonly optionsSchema: JsonSchema;
  protected overideStateManagement: boolean = false;

  protected readonly formDataApi = inject(FormDataApi);
  protected readonly controlReadyApi = inject(ControlReadyApi);
  protected readonly schemaApi = inject(SchemaApi);
  private readonly systemConfigurationApi = inject(SystemConfigurationApi);
  private readonly logger = inject(LoggerService, { optional: true });

  protected readonly languageCode = computed(() => this.systemConfigurationApi.getLanguageCode());
  protected readonly controlErrors = signal<CustomValidationError[]>([]);
  protected readonly isInvalid = computed(() => this.controlErrors().length > 0);
  protected readonly controlValue = signal<unknown>(undefined);
  protected readonly controlSynced = signal(0);

  constructor() {
    effect(() => {
      const element = this.uiElement();
      this.schemaApi.validateElementOptions(
        ElementRegistryKind.FormControl,
        element.controlSelector,
        this.optionsSchema,
        element.options ?? {},
      );
    });

    effect(() => {
      const controlId = this.uiElement().controlId;
      if (!this.formDataApi.hasControl(controlId)) {
        const message = MissingControlMessage(controlId);
        this.logger?.error(message);
        throw new JsonSchemaRendererError(message);
      }
    });

    effect((onCleanup) => {
      const controlId = this.uiElement().controlId;
      if (!this.formDataApi.hasControl(controlId) || this.overideStateManagement) {
        return;
      }

      this.syncControlValue();
      this.syncControlErrors();
      this.markControlSynced();

      const subscription = this.formDataApi.events(controlId).subscribe((event) => {
        this.onControlEvent(event);
      });
      onCleanup(() => subscription.unsubscribe());
    });
  }

  ngAfterViewInit(): void {
    this.controlReadyApi.markReady(this.uiElement().controlId);
  }

  private onControlEvent(event: FormControlEvent): void {
    if (event.type === FormControlEventType.ValueChange) {
      this.syncControlValue();
      this.hideControlErrors();
    } else if (event.type === FormControlEventType.TouchedChange) {
      if (event.touched) {
        this.syncControlErrors();
      } else {
        this.hideControlErrors();
      }
    } else if (
      event.type === FormControlEventType.StatusChange &&
      this.formDataApi.isDisabled(this.uiElement().controlId)
    ) {
      this.hideControlErrors();
    }

    this.markControlSynced();
    this.logger?.debug(ControlEventHandledMessage(this.uiElement().controlId, event.type));
  }

  private syncControlValue(): void {
    const controlId = this.uiElement().controlId;
    this.controlValue.set(this.formDataApi.getValue(controlId));
  }

  private markControlSynced(): void {
    this.controlSynced.update((count) => count + 1);
  }

  private syncControlErrors(): void {
    const controlId = this.uiElement().controlId;
    const showErrors =
      this.formDataApi.isInvalid(controlId) && this.formDataApi.isTouched(controlId);
    this.controlErrors.set(showErrors ? this.formDataApi.getErrors(controlId) : []);
  }

  private hideControlErrors(): void {
    this.controlErrors.set([]);
  }
}
