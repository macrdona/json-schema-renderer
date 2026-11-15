import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { JsonSchemaForm } from '@macrdona/json-schema-renderer-core';
import { DemoPageTitle, ReadyStateLabel } from '../../constants';
import { complexFormDefinition, partialComplexFormData } from '../../schemas';
import { demoSystemConfiguration } from '../../schemas/system-configuration';

@Component({
  selector: 'app-partial-form',
  imports: [JsonSchemaForm],
  templateUrl: './partial-form.html',
  styleUrl: './partial-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartialFormPage {
  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly formDefinition = complexFormDefinition;
  protected readonly formData = partialComplexFormData;
  protected readonly systemConfiguration = demoSystemConfiguration;
  protected readonly isReady = signal(false);

  protected onFormReady(): void {
    this.isReady.set(true);
  }
}
