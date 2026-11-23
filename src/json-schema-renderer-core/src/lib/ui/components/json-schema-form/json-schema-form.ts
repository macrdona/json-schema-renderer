import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ExternalValidationErrors,
  FormDefinition,
  FormSubmitResult,
  RenderType,
  SystemConfiguration,
} from '../../../domain/models';
import {
  BindingEvaluationService,
  ConditionEvaluationService,
  ControlActionService,
  ControlReadyApi,
  ControlReadyService,
  ElementChangeApi,
  ElementChangeService,
  FormDataApi,
  FormService,
  LoggerApi,
  LoggerService,
  SchemaApi,
  SchemaService,
  SupplementalDataService,
  SystemConfigurationApi,
  SystemConfigurationService,
} from '../../../domain/services';
import { UiElementMap } from '../ui-element-map/ui-element-map';

/**
 * Renders a form from a form definition. Each instance owns its own services, so multiple forms on one page never share state.
 *
 * On initialization, it validates the system configuration and schemas, parses the supplemental data and form data, registers the
 * view model bindings, and renders the UI schema. Once every control is ready, the view model bindings are started and
 * {@link formReady} emits. Call {@link submit} to validate the form and get its data.
 *
 * Inputs:
 * - `formDefinition` (required): the form definition containing the data, UI, view model, and supplemental data schemas
 * - `systemConfiguration` (required): the system configuration of the form
 * - `supplementalData`: the read-only data referenced by view model conditions
 * - `formData`: the initial form data
 * - `externalErrors`: the external validation errors applied to the form controls every time they change
 *
 * Outputs:
 * - `formReady`: emits once every control has been rendered and the view model bindings have started
 *
 * Methods:
 * - `submit()` (public): validates the form and returns its data or validation errors
 * - `ngOnInit()` (public): initializes the form from its inputs
 * - `ngOnDestroy()` (public): clears the cached schemas of the form
 */
@Component({
  selector: 'json-schema-form',
  templateUrl: './json-schema-form.html',
  styleUrl: './json-schema-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    SystemConfigurationService,
    SystemConfigurationApi,
    LoggerService,
    LoggerApi,
    SchemaApi,
    ControlReadyService,
    ControlReadyApi,
    SupplementalDataService,
    FormService,
    FormDataApi,
    ElementChangeService,
    ElementChangeApi,
    ConditionEvaluationService,
    ControlActionService,
    BindingEvaluationService,
  ],
  imports: [UiElementMap],
  host: {
    class: 'json-schema-form',
  },
})
export class JsonSchemaForm implements OnInit, OnDestroy {
  /** The form definition containing the data, UI, view model, and supplemental data schemas. Read once on initialization. */
  readonly formDefinition = input.required<FormDefinition>();
  /** The system configuration of the form. Read once on initialization. */
  readonly systemConfiguration = input.required<Partial<SystemConfiguration>>();
  /** The read-only data referenced by view model conditions. Read once on initialization. */
  readonly supplementalData = input<Record<string, unknown> | null>();
  /** The initial form data. Read once on initialization. */
  readonly formData = input<Record<string, unknown> | null>();
  /** The external validation errors (e.g. errors returned by a server) applied to the form controls every time they change. */
  readonly externalErrors = input<ExternalValidationErrors | null>(null);
  /** Emits once every control has been rendered and the view model bindings have started. */
  readonly formReady = output<void>();

  protected readonly isInitialized = signal(false);

  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private readonly schemaService = inject(SchemaService);
  private readonly supplementalDataService = inject(SupplementalDataService);
  private readonly formService = inject(FormService);
  private readonly controlReadyService = inject(ControlReadyService);
  private readonly bindingEvaluationService = inject(BindingEvaluationService);
  private readonly logger = inject(LoggerService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      const payload = this.externalErrors();
      if (!this.isInitialized() || payload === null) {
        return;
      }

      this.formService.applyExternalErrors(payload.errors);
    });
  }

  /**
   * Initializes the form from its inputs. Every validation error stops the form from rendering.
   *
   * @throws {JsonSchemaRendererCoreError} when the system configuration is invalid, or the form model bindings are invalid
   * @throws {SchemaValidationError} when a schema in the form definition does not conform to its meta-schema
   * @throws {JsonSchemaParserError} when the form data or supplemental data is not an object, or a form data value cannot be parsed against its property schema
   * @throws {JsonSchemaTypeError} when a property schema has a missing or invalid type
   * @throws {JsonSchemaPropertyError} when an array schema does not declare a single items schema
   * @throws {JsonSchemaRefResolutionError} when a $ref in the data schema cannot be resolved or is circular
   * @throws {InvalidPropertyIdError} when a control identifier or watched field in the view model schema is invalid
   */
  ngOnInit(): void {
    this.systemConfigurationService.initialize(this.systemConfiguration(), RenderType.Form);
    this.logger.debug('Configuration validated.');

    this.schemaService.initialize(
      this.systemConfigurationService.getInstanceId(),
      this.formDefinition(),
    );
    this.logger.debug('Schemas validated.');

    this.supplementalDataService.initialize(
      this.formDefinition().supplementalDataSchema,
      this.supplementalData(),
    );
    this.logger.debug('Supplemental data parsed.');

    this.formService.initialize(this.formData());
    this.logger.debug('Form data parsed.');

    this.bindingEvaluationService.register(this.formDefinition().viewModelSchema);
    this.logger.debug('View model bindings registered.');

    this.controlReadyService.initialize(this.formDefinition().uiSchema);
    this.controlReadyService
      .whenAllReady()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.bindingEvaluationService.start();
        this.logger.debug('View model bindings started.');
        this.formReady.emit();
      });

    this.isInitialized.set(true);
    this.logger.debug('Form initialization completed.');
  }

  /**
   * Submits the form after updating the validity of every control. When the form is valid and form data cleanup is enabled,
   * empty values (null, undefined, and empty strings) are removed from the data.
   *
   * @returns the submission result with either the validation errors of every invalid control or the form data
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  submit(): FormSubmitResult {
    return this.formService.submit();
  }

  /**
   * Clears the cached schemas of the form.
   */
  ngOnDestroy(): void {
    this.schemaService.clear(this.systemConfigurationService.getInstanceId());
  }
}
