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
  MissingControlError,
} from '../../../domain/models';
import {
  ControlReadyApi,
  FormDataApi,
  LoggerApi,
  SchemaApi,
  SystemConfigurationApi,
} from '../../../domain/services';

const MissingControlMessage = (controlId: string): string =>
  `Control id "${controlId}" was not found as a form control or form array.`;
const ControlEventHandledMessage = (controlId: string, eventType: FormControlEventType): string =>
  `Control "${controlId}" handled ${eventType}.`;

/**
 * Base class for custom form controls (elements that read and update a form control or form array).
 * Form controls are registered through `CUSTOM_FORM_CONTROLS_TOKENS`, and read and update their data through {@link FormDataApi}.
 *
 * By default, the control state is kept in sync with the form: `controlValue` and `controlErrors` are updated on every control event,
 * `controlSynced` is incremented after each sync, and the events are re-emitted through `controlEvents$`. Subclasses can set
 * `overrideStateManagement` to true to manage the control state themselves.
 *
 * The element options are validated against {@link optionsSchema} every time the UI element changes, and a {@link SchemaValidationError}
 * is thrown when they do not conform to it. A {@link MissingControlError} is thrown when the control identifier does not refer to a
 * form control or form array.
 *
 * Inputs:
 * - `uiElement` (required): the control element of the UI schema rendered by this component
 *
 * Properties:
 * - `optionsSchema` (public, abstract): the schema used to validate the options of the control element
 * - `overrideStateManagement` (protected): when true, `controlValue`, `controlErrors`, `controlSynced`, and `controlEvents$` are not
 *   kept in sync with the form. Defaults to false.
 * - `formDataApi` (protected): the {@link FormDataApi} used to read and update the form data
 * - `controlReadyApi` (protected): the {@link ControlReadyApi} used to mark the control as ready
 * - `schemaApi` (protected): the {@link SchemaApi} of the current form or view
 * - `systemConfigurationApi` (protected): the {@link SystemConfigurationApi} of the current form or view
 * - `logger` (protected): the {@link LoggerApi} used to log messages
 * - `destroyRef` (protected): the `DestroyRef` of the component, used to clean up subscriptions
 * - `languageCode` (protected): a signal of the language code from the system configuration, used to resolve translations
 * - `controlValue` (protected): a signal of the current value of the control
 * - `controlErrors` (protected): a signal of the current validation errors of the control
 * - `controlSynced` (protected): a signal counter incremented every time the control state is synced; read it in a `computed()` to
 *   re-evaluate state the form does not expose as a signal (e.g. touched or disabled)
 * - `controlEvents$` (protected): an observable of the control events, emitted after the control state is synced
 *
 * Methods:
 * - `ngAfterViewInit()` (public): marks the control as ready
 */
@Directive()
export abstract class AbstractCustomFormControl implements AfterViewInit {
  /** The control element of the UI schema rendered by this component. */
  readonly uiElement = input.required<ControlElement>();

  /** The schema used to validate the options of the control element. */
  abstract readonly optionsSchema: JsonSchema;
  protected overrideStateManagement: boolean = false;

  protected readonly formDataApi = inject(FormDataApi);
  protected readonly controlReadyApi = inject(ControlReadyApi);
  protected readonly schemaApi = inject(SchemaApi);
  protected readonly systemConfigurationApi = inject(SystemConfigurationApi);
  protected readonly logger = inject(LoggerApi);
  protected readonly destroyRef = inject(DestroyRef);

  protected readonly languageCode = computed(() => this.systemConfigurationApi.getLanguageCode());
  protected readonly controlErrors = signal<CustomValidationError[]>([]);
  protected readonly controlValue = signal<unknown>(undefined);
  protected readonly controlSynced = signal(0);

  readonly #controlEventsSubject = new Subject<FormControlEvent>();
  protected readonly controlEvents$: Observable<FormControlEvent> =
    this.#controlEventsSubject.asObservable();

  constructor() {
    this.destroyRef.onDestroy(() => this.#controlEventsSubject.complete());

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
        throw new MissingControlError(MissingControlMessage(controlId), controlId);
      }
    });

    effect((onCleanup) => {
      const controlId = this.uiElement().controlId;
      if (!this.formDataApi.hasControl(controlId) || this.overrideStateManagement) {
        return;
      }

      this.#syncControlValue();
      this.#syncControlErrors();
      this.#onControlUpdate();

      const subscription = this.formDataApi.events(controlId).subscribe((event) => {
        this.#onControlEvent(event);
      });
      onCleanup(() => subscription.unsubscribe());
    });
  }

  /**
   * Marks the control as ready once its view has been initialized. Subclasses overriding this method must call `super.ngAfterViewInit()`,
   * otherwise the form never emits its ready event.
   *
   * @see ControlReadyApi
   */
  ngAfterViewInit(): void {
    this.controlReadyApi.markReady(this.uiElement().controlId);
  }

  #onControlEvent(event: FormControlEvent): void {
    if (event.type === FormControlEventType.ValueChange) {
      this.#syncControlValue();
    }

    this.#syncControlErrors();
    this.#onControlUpdate();
    this.#controlEventsSubject.next(event);
    this.logger.debug(ControlEventHandledMessage(this.uiElement().controlId, event.type));
  }

  #onControlUpdate(): void {
    this.controlSynced.update((count) => count + 1);
  }

  #syncControlValue(): void {
    const controlId = this.uiElement().controlId;
    this.controlValue.set(this.formDataApi.getValue(controlId));
  }

  #syncControlErrors(): void {
    this.controlErrors.set(this.formDataApi.getErrors(this.uiElement().controlId));
  }
}
