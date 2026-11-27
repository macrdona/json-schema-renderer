import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { JsonSchemaForm } from '@macrdona/json-schema-renderer-core';
import { DataSourceApi } from '@macrdona/json-schema-renderer-kit';
import { DemoPageTitle, ReadyStateLabel } from '../../constants';
import {
  dataSourcesFormData,
  dataSourcesFormDefinition,
  registerDataSourcesDemoSources,
} from '../../schemas';
import { demoSystemConfiguration } from '../../schemas/system-configuration';

@Component({
  selector: 'app-data-sources',
  imports: [JsonSchemaForm],
  templateUrl: './data-sources.html',
  styleUrl: './data-sources.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DataSourceApi],
})
export class DataSourcesPage {
  constructor() {
    registerDataSourcesDemoSources(inject(DataSourceApi));
  }

  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly formDefinition = dataSourcesFormDefinition;
  protected readonly formData = dataSourcesFormData;
  protected readonly systemConfiguration = demoSystemConfiguration;
  protected readonly isReady = signal(false);

  protected onFormReady(): void {
    this.isReady.set(true);
  }
}
