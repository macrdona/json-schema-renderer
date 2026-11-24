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
 *
 * Methods:
 * - `ngOnInit()` (public): initializes the view from its inputs
 * - `ngOnDestroy()` (public): clears the cached schemas of the view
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
export class JsonSchemaView implements OnInit, OnDestroy {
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

  protected readonly isInitialized = signal(false);

  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private readonly schemaService = inject(SchemaService);
  private readonly supplementalDataService = inject(SupplementalDataService);
  private readonly viewDataService = inject(ViewDataService);
  private readonly controlReadyService = inject(ControlReadyService);
  private readonly bindingEvaluationService = inject(BindingEvaluationService);
  private readonly logger = inject(LoggerService);
  private readonly destroyRef = inject(DestroyRef);

  /**
   * Initializes the view from its inputs. Every validation error stops the view from rendering.
   *
   * @throws {JsonSchemaRendererCoreError} when the system configuration is invalid, or the view model bindings are invalid
   * @throws {SchemaValidationError} when a schema in the view definition does not conform to its meta-schema
   * @throws {JsonSchemaParserError} when the view data or supplemental data is not an object, or a view data value cannot be parsed against its property schema
   * @throws {JsonSchemaTypeError} when a property schema has a missing or invalid type
   * @throws {JsonSchemaPropertyError} when an array schema does not declare a single items schema
   * @throws {JsonSchemaRefResolutionError} when a $ref in the data schema cannot be resolved or is circular
   * @throws {InvalidPropertyIdError} when a control identifier or watched field in the view model schema is invalid
   */
  ngOnInit(): void {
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
  }

  /**
   * Clears the cached schemas of the view.
   */
  ngOnDestroy(): void {
    this.schemaService.clear(this.systemConfigurationService.getInstanceId());
  }
}
