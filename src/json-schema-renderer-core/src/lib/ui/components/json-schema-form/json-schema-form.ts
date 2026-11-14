import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { FormDefinition, RenderType, SystemConfiguration } from '../../../domain/models';
import {
  LoggerService,
  SchemaApi,
  SchemaService,
  SystemConfigurationService,
} from '../../../domain/services';

@Component({
  selector: 'json-schema-form',
  templateUrl: './json-schema-form.html',
  styleUrl: './json-schema-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [SystemConfigurationService, LoggerService, SchemaApi],
  host: {
    class: 'json-schema-form',
  },
})
export class JsonSchemaForm implements OnInit, OnDestroy {
  readonly formDefinition = input.required<FormDefinition>();
  readonly systemConfiguration = input.required<Partial<SystemConfiguration>>();

  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private readonly schemaService = inject(SchemaService);
  private readonly logger = inject(LoggerService);

  ngOnInit(): void {
    this.systemConfigurationService.initialize(this.systemConfiguration(), RenderType.Form);
    this.logger.debug('Configuration validated.');

    this.schemaService.initialize(
      this.systemConfigurationService.getInstanceId(),
      this.formDefinition(),
    );
    this.logger.debug('Schemas validated.');

    this.logger.debug('Form initialization completed.');
  }

  ngOnDestroy(): void {
    this.schemaService.clear(this.systemConfigurationService.getInstanceId());
  }
}
