import { ChangeDetectionStrategy, Component, inject, input, OnInit } from '@angular/core';
import { RenderType, SystemConfiguration, ViewDefinition } from '../../../domain/models';
import { SchemaApi, SchemaService, SystemConfigurationService } from '../../../domain/services';

@Component({
  selector: 'json-schema-view',
  templateUrl: './json-schema-view.html',
  styleUrl: './json-schema-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [SystemConfigurationService, SchemaService, SchemaApi],
  host: {
    class: 'json-schema-view',
  },
})
export class JsonSchemaView implements OnInit {
  readonly viewDefinition = input.required<ViewDefinition>();
  readonly systemConfiguration = input.required<Partial<SystemConfiguration>>();

  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private readonly schemaService = inject(SchemaService);

  ngOnInit(): void {
    this.systemConfigurationService.initialize(this.systemConfiguration(), RenderType.View);
    this.schemaService.initialize(this.viewDefinition());
  }
}
