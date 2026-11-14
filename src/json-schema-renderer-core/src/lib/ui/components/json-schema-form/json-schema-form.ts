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
import { FormDefinition, RenderType, SystemConfiguration } from '../../../domain/models';
import {
  ControlReadyService,
  LoggerService,
  SchemaApi,
  SchemaService,
  SystemConfigurationService,
} from '../../../domain/services';
import { UiElementMap } from '../ui-element-map/ui-element-map';

@Component({
  selector: 'json-schema-form',
  templateUrl: './json-schema-form.html',
  styleUrl: './json-schema-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [SystemConfigurationService, LoggerService, SchemaApi, ControlReadyService],
  imports: [UiElementMap],
  host: {
    class: 'json-schema-form',
  },
})
export class JsonSchemaForm implements OnInit, OnDestroy {
  readonly formDefinition = input.required<FormDefinition>();
  readonly systemConfiguration = input.required<Partial<SystemConfiguration>>();
  readonly formReady = output<void>();

  protected readonly isInitialized = signal(false);

  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private readonly schemaService = inject(SchemaService);
  private readonly controlReadyService = inject(ControlReadyService);
  private readonly logger = inject(LoggerService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.systemConfigurationService.initialize(this.systemConfiguration(), RenderType.Form);
    this.logger.debug('Configuration validated.');

    this.schemaService.initialize(
      this.systemConfigurationService.getInstanceId(),
      this.formDefinition(),
    );
    this.logger.debug('Schemas validated.');

    this.controlReadyService.initialize(this.formDefinition().uiSchema);
    this.controlReadyService
      .whenAllReady()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.formReady.emit();
      });

    this.isInitialized.set(true);
    this.logger.debug('Form initialization completed.');
  }

  ngOnDestroy(): void {
    this.schemaService.clear(this.systemConfigurationService.getInstanceId());
  }
}
