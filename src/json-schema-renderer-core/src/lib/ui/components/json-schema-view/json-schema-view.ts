import { ChangeDetectionStrategy, Component, inject, input, OnInit } from '@angular/core';
import { RenderType, SystemConfiguration, ViewDefinition } from '../../../domain/models';
import {
  LoggerService,
  SchemaApi,
  SchemaService,
  SystemConfigurationService,
} from '../../../domain/services';

@Component({
  selector: 'json-schema-view',
  templateUrl: './json-schema-view.html',
  styleUrl: './json-schema-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [SystemConfigurationService, LoggerService, SchemaApi],
  host: {
    class: 'json-schema-view',
  },
})
export class JsonSchemaView implements OnInit {
  readonly viewDefinition = input.required<ViewDefinition>();
  readonly systemConfiguration = input.required<Partial<SystemConfiguration>>();

  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private readonly schemaService = inject(SchemaService);
  private readonly logger = inject(LoggerService);

  ngOnInit(): void {
    this.systemConfigurationService.initialize(this.systemConfiguration(), RenderType.View);
    this.logger.debug('Configuration validated.');

    this.schemaService.initialize(
      this.systemConfigurationService.getInstanceId(),
      this.viewDefinition(),
    );
    this.logger.debug('Schemas validated.');

    this.logger.debug('View initialization completed.');
  }
}
