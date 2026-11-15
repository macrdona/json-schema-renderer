import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { JsonSchemaForm } from '@macrdona/json-schema-renderer-core';
import { DemoPageTitle, ReadyStateLabel } from '../../constants';
import { complexFormDefinition, emptyComplexFormData } from '../../schemas';
import { demoSystemConfiguration } from '../../schemas/system-configuration';

@Component({
  selector: 'app-empty-form',
  imports: [JsonSchemaForm],
  templateUrl: './empty-form.html',
  styleUrl: './empty-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyFormPage {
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
