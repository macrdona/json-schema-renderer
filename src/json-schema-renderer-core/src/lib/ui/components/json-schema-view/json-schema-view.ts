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
  ControlReadyService,
  LoggerService,
  SchemaApi,
  SchemaService,
  SystemConfigurationService,
} from '../../../domain/services';
import { UiElementMap } from '../ui-element-map/ui-element-map';

@Component({
  selector: 'json-schema-view',
  templateUrl: './json-schema-view.html',
  styleUrl: './json-schema-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [SystemConfigurationService, LoggerService, SchemaApi, ControlReadyService],
  imports: [UiElementMap],
  host: {
    class: 'json-schema-view',
  },
})
export class JsonSchemaView implements OnInit, OnDestroy {
  readonly viewDefinition = input.required<ViewDefinition>();
  readonly systemConfiguration = input.required<Partial<SystemConfiguration>>();
  readonly viewReady = output<void>();

  protected readonly isInitialized = signal(false);

  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private readonly schemaService = inject(SchemaService);
  private readonly controlReadyService = inject(ControlReadyService);
  private readonly logger = inject(LoggerService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.systemConfigurationService.initialize(this.systemConfiguration(), RenderType.View);
    this.logger.debug('Configuration validated.');

    this.schemaService.initialize(
      this.systemConfigurationService.getInstanceId(),
      this.viewDefinition(),
    );
    this.logger.debug('Schemas validated.');

    this.controlReadyService.initialize(this.viewDefinition().uiSchema);
    this.controlReadyService
      .whenAllReady()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.viewReady.emit();
      });

    this.isInitialized.set(true);
    this.logger.debug('View initialization completed.');
  }

  ngOnDestroy(): void {
    this.schemaService.clear(this.systemConfigurationService.getInstanceId());
  }
}
