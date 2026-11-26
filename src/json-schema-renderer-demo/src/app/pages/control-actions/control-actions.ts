import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { JsonSchemaForm } from '@macrdona/json-schema-renderer-core';
import { DataSourceApi } from '@macrdona/json-schema-renderer-kit';
import { DemoPageTitle, ReadyStateLabel } from '../../constants';
import {
  controlActionsFormData,
  controlActionsFormDefinition,
  registerControlActionsDataSources,
} from '../../schemas';
import { demoSystemConfiguration } from '../../schemas/system-configuration';

@Component({
  selector: 'app-control-actions',
  imports: [JsonSchemaForm],
  templateUrl: './control-actions.html',
  styleUrl: './control-actions.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DataSourceApi],
})
export class ControlActionsPage {
  constructor() {
    registerControlActionsDataSources(inject(DataSourceApi));
  }

  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly formDefinition = controlActionsFormDefinition;
  protected readonly formData = controlActionsFormData;
  protected readonly systemConfiguration = demoSystemConfiguration;
  protected readonly isReady = signal(false);

  protected onFormReady(): void {
    this.isReady.set(true);
  }
}
