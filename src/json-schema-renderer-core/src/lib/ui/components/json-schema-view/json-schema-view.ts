import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RenderType, SystemConfiguration, ViewDefinition } from '../../../domain/models';
import {
  BindingEvaluationService,
  ConditionEvaluationService,
  ControlReadyApi,
  ControlReadyService,
  ElementChangeApi,
  ElementChangeService,
  LoggerService,
  SchemaApi,
  SchemaService,
  SupplementalDataService,
  SystemConfigurationApi,
  SystemConfigurationService,
  ViewDataApi,
  ViewDataService,
} from '../../../domain/services';
import { UiElementMap } from '../ui-element-map/ui-element-map';

const ViewInitializationFailedMessage = 'View initialization failed.';

@Component({
  selector: 'json-schema-view',
  templateUrl: './json-schema-view.html',
  styleUrl: './json-schema-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    SystemConfigurationService,
    SystemConfigurationApi,
    LoggerService,
    SchemaApi,
    ControlReadyService,
    ControlReadyApi,
    SupplementalDataService,
    ViewDataService,
    ViewDataApi,
    ElementChangeService,
    ElementChangeApi,
    ConditionEvaluationService,
    BindingEvaluationService,
  ],
  imports: [UiElementMap],
  host: {
    class: 'json-schema-view',
  },
})
export class JsonSchemaView implements OnInit, OnDestroy {
  readonly viewDefinition = input.required<ViewDefinition>();
  readonly systemConfiguration = input.required<Partial<SystemConfiguration>>();
  readonly supplementalData = input<Record<string, unknown> | null>();
  readonly viewData = input<Record<string, unknown> | null>();
  readonly viewReady = output<void>();

  protected readonly isInitialized = signal(false);

  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private readonly schemaService = inject(SchemaService);
  private readonly supplementalDataService = inject(SupplementalDataService);
  private readonly viewDataService = inject(ViewDataService);
  private readonly controlReadyService = inject(ControlReadyService);
  private readonly bindingEvaluationService = inject(BindingEvaluationService);
  private readonly logger = inject(LoggerService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    try {
      this.systemConfigurationService.initialize(this.systemConfiguration(), RenderType.View);
      this.logger.debug('Configuration validated.');

      this.schemaService.initialize(
        this.systemConfigurationService.getInstanceId(),
        this.viewDefinition(),
      );
      this.logger.debug('Schemas validated.');

      this.supplementalDataService.initialize(
        this.viewDefinition().supplementalDataSchema,
        this.supplementalData(),
      );
      this.logger.debug('Supplemental data parsed.');

      this.viewDataService.initialize(this.viewData());
      this.logger.debug('View data parsed.');

      this.bindingEvaluationService.register(this.viewDefinition().viewModelSchema);
      this.logger.debug('View model bindings registered.');

      this.controlReadyService.initialize(this.viewDefinition().uiSchema);
      this.controlReadyService
        .whenAllReady()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {
          this.bindingEvaluationService.start();
          this.logger.debug('View model bindings started.');
          this.viewReady.emit();
        });

      this.isInitialized.set(true);
      this.logger.debug('View initialization completed.');
    } catch (error) {
      this.logger.error(ViewInitializationFailedMessage);
      throw error;
    }
  }

  ngOnDestroy(): void {
    this.schemaService.clear(this.systemConfigurationService.getInstanceId());
  }
}
