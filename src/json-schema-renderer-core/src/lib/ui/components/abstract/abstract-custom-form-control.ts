import {
  AfterViewInit,
  computed,
  DestroyRef,
  Directive,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Observable, Subject } from 'rxjs';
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
  protected overrideStateManagement: boolean = false;

  protected readonly formDataApi = inject(FormDataApi);
  protected readonly controlReadyApi = inject(ControlReadyApi);
  protected readonly schemaApi = inject(SchemaApi);
  private readonly systemConfigurationApi = inject(SystemConfigurationApi);
  private readonly logger = inject(LoggerService, { optional: true });
  protected readonly destroyRef = inject(DestroyRef);

  protected readonly languageCode = computed(() => this.systemConfigurationApi.getLanguageCode());
  protected readonly controlErrors = signal<CustomValidationError[]>([]);
  protected readonly controlValue = signal<unknown>(undefined);
  protected readonly controlSynced = signal(0);

  private readonly controlEventsSubject = new Subject<FormControlEvent>();
  protected readonly controlEvents$: Observable<FormControlEvent> =
    this.controlEventsSubject.asObservable();

  constructor() {
    this.destroyRef.onDestroy(() => this.controlEventsSubject.complete());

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
      if (!this.formDataApi.hasControl(controlId) || this.overrideStateManagement) {
        return;
      }

      this.syncControlValue();
      this.syncControlErrors();
      this.onControlUpdate();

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
    }

    this.syncControlErrors();
    this.onControlUpdate();
    this.controlEventsSubject.next(event);
    this.logger?.debug(ControlEventHandledMessage(this.uiElement().controlId, event.type));
  }

  private onControlUpdate(): void {
    this.controlSynced.update((count) => count + 1);
  }

  private syncControlValue(): void {
    const controlId = this.uiElement().controlId;
    this.controlValue.set(this.formDataApi.getValue(controlId));
  }

  private syncControlErrors(): void {
    this.controlErrors.set(this.formDataApi.getErrors(this.uiElement().controlId));
  }
}
