import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { InitializationStatus } from '../../constants';
import {
  JsonSchemaRendererCoreError,
  RenderType,
  SystemConfiguration,
  UiSchema,
  ViewDefinition,
} from '../../../domain/models';
import {
  BindingEvaluationService,
  ConditionEvaluationService,
  ControlReadyApi,
  ControlReadyService,
  ElementChangeApi,
  ElementChangeService,
  LoggerApi,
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

const UninitializedMessage = 'View has not been initialized.';
const AlreadyInitializedMessage = 'View has already been initialized.';

/**
 * Renders a read-only view from a view definition. Each instance owns its own services, so multiple views on one page never share state.
 *
 * On initialization, it validates the system configuration and schemas, parses the supplemental data and view data, registers the
 * view model bindings, and renders the UI schema. Once every control is ready, the view model bindings are started and
 * {@link viewReady} emits. Views do not support control action bindings or onChange triggers.
 *
 * Inputs:
 * - `viewDefinition` (required): the view definition containing the data, UI, view model, and supplemental data schemas
 * - `systemConfiguration` (required): the system configuration of the view
 * - `supplementalData`: the read-only data referenced by view model conditions
 * - `viewData`: the data displayed by the view
 *
 * Outputs:
 * - `viewReady`: emits once every control has been rendered and the view model bindings have started
 */
@Component({
  selector: 'json-schema-view',
  templateUrl: './json-schema-view.html',
  styleUrl: './json-schema-view.scss',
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
export class JsonSchemaView {
  /** The view definition containing the data, UI, view model, and supplemental data schemas. Read once on initialization. */
  readonly viewDefinition = input.required<ViewDefinition>();
  /** The system configuration of the view. Read once on initialization. */
  readonly systemConfiguration = input.required<Partial<SystemConfiguration>>();
  /** The read-only data referenced by view model conditions. Read once on initialization. */
  readonly supplementalData = input<Record<string, unknown> | null>();
  /** The data displayed by the view. Read once on initialization. */
  readonly viewData = input<Record<string, unknown> | null>();
  /** Emits once every control has been rendered and the view model bindings have started. */
  readonly viewReady = output<void>();

  protected readonly uiSchema = signal<UiSchema | null>(null);
  readonly #initializationStatus = signal<InitializationStatus | null>(null);

  readonly #systemConfigurationService = inject(SystemConfigurationService);
  readonly #schemaService = inject(SchemaService);
  readonly #supplementalDataService = inject(SupplementalDataService);
  readonly #viewDataService = inject(ViewDataService);
  readonly #controlReadyService = inject(ControlReadyService);
  readonly #bindingEvaluationService = inject(BindingEvaluationService);
  readonly #logger = inject(LoggerService);
  readonly #destroyRef = inject(DestroyRef);

  protected ngOnInit(): void {
    if (this.#initializationStatus() !== null) {
      throw new JsonSchemaRendererCoreError(AlreadyInitializedMessage);
    }

    this.#initializationStatus.set(InitializationStatus.Started);

    try {
      const viewDefinition = this.viewDefinition();

      this.#systemConfigurationService.initialize(this.systemConfiguration(), RenderType.View);
      this.#logger.debug('Configuration validated.');

      this.#schemaService.initialize(
        this.#systemConfigurationService.getInstanceId(),
        viewDefinition,
      );
      this.#logger.debug('Schemas validated.');

      this.#supplementalDataService.initialize(
        viewDefinition.supplementalDataSchema,
        this.supplementalData(),
      );
      this.#logger.debug('Supplemental data parsed.');

      this.#viewDataService.initialize(this.viewData());
      this.#logger.debug('View data parsed.');

      this.#bindingEvaluationService.register(viewDefinition.viewModelSchema);
      this.#logger.debug('View model bindings registered.');

      this.#controlReadyService.initialize(viewDefinition.uiSchema);
      this.#controlReadyService
        .whenAllReady()
        .pipe(takeUntilDestroyed(this.#destroyRef))
        .subscribe(() => {
          this.#bindingEvaluationService.start();
          this.#logger.debug('View model bindings started.');
          this.viewReady.emit();
        });

      this.uiSchema.set(viewDefinition.uiSchema);
      this.#initializationStatus.set(InitializationStatus.Completed);
      this.#logger.debug('View initialization completed.');
    } catch (error: unknown) {
      this.#initializationStatus.set(InitializationStatus.Error);
      throw error;
    }
  }

  protected ngOnDestroy(): void {
    if (this.#initializationStatus() === null) {
      throw new JsonSchemaRendererCoreError(UninitializedMessage);
    }

    this.#schemaService.clear(this.#systemConfigurationService.getInstanceId());
  }
}
