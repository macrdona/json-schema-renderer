import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { JsonSchemaForm } from '@macrdona/json-schema-renderer-core';
import { DemoPageTitle, ReadyStateLabel } from '../../constants';
import { controlActionsFormData, controlActionsFormDefinition } from '../../schemas';
import { demoSystemConfiguration } from '../../schemas/system-configuration';

@Component({
  selector: 'app-control-actions',
  imports: [JsonSchemaForm],
  templateUrl: './control-actions.html',
  styleUrl: './control-actions.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ControlActionsPage {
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
