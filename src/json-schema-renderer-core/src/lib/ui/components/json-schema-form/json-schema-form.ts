import { ChangeDetectionStrategy, Component, inject, input, OnInit } from '@angular/core';
import { FormDefinition, RenderType, SystemConfiguration } from '../../../domain/models';
import { SchemaApi, SchemaService, SystemConfigurationService } from '../../../domain/services';

@Component({
  selector: 'json-schema-form',
  templateUrl: './json-schema-form.html',
  styleUrl: './json-schema-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [SystemConfigurationService, SchemaService, SchemaApi],
  host: {
    class: 'json-schema-form',
  },
})
export class JsonSchemaForm implements OnInit {
  readonly formDefinition = input.required<FormDefinition>();
  readonly systemConfiguration = input.required<Partial<SystemConfiguration>>();

  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private readonly schemaService = inject(SchemaService);

  ngOnInit(): void {
    this.systemConfigurationService.initialize(this.systemConfiguration(), RenderType.Form);
    this.schemaService.initialize(this.formDefinition());
  }
}
