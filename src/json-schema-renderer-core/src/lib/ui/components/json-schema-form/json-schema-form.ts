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
  LoggerService,
  SchemaApi,
  SchemaService,
  SupplementalDataService,
  SystemConfigurationApi,
  SystemConfigurationService,
} from '../../../domain/services';
import { UiElementMap } from '../ui-element-map/ui-element-map';

const FormInitializationFailedMessage = 'Form initialization failed.';

@Component({
  selector: 'json-schema-form',
  templateUrl: './json-schema-form.html',
  styleUrl: './json-schema-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    SystemConfigurationService,
    SystemConfigurationApi,
    LoggerService,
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
  readonly formDefinition = input.required<FormDefinition>();
  readonly systemConfiguration = input.required<Partial<SystemConfiguration>>();
  readonly supplementalData = input<Record<string, unknown> | null>();
  readonly formData = input<Record<string, unknown> | null>();
  readonly externalErrors = input<ExternalValidationErrors | null>(null);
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

  ngOnInit(): void {
    try {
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
    } catch (error) {
      this.logger.error(FormInitializationFailedMessage);
      throw error;
    }
  }

  submit(): FormSubmitResult {
    return this.formService.submit();
  }

  ngOnDestroy(): void {
    this.schemaService.clear(this.systemConfigurationService.getInstanceId());
  }
}
