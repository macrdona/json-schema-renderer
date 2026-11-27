import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { JsonSchemaForm } from '@macrdona/json-schema-renderer-core';
import { DataSourceApi } from '@macrdona/json-schema-renderer-kit';
import { DemoPageTitle, ReadyStateLabel } from '../../constants';
import {
  complexFormDefinition,
  emptyComplexFormData,
  registerComplexFormDataSources,
} from '../../schemas';
import { demoSystemConfiguration } from '../../schemas/system-configuration';

@Component({
  selector: 'app-empty-form',
  imports: [JsonSchemaForm],
  templateUrl: './empty-form.html',
  styleUrl: './empty-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DataSourceApi],
})
export class EmptyFormPage {
  constructor() {
    registerComplexFormDataSources(inject(DataSourceApi));
  }

  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly formDefinition = complexFormDefinition;
  protected readonly formData = emptyComplexFormData;
  protected readonly systemConfiguration = demoSystemConfiguration;
  protected readonly isReady = signal(false);

  protected onFormReady(): void {
    this.isReady.set(true);
  }
}
