import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { JsonSchemaForm } from '@macrdona/json-schema-renderer-core';
import { DataSourceApi } from '@macrdona/json-schema-renderer-kit';
import {
  DemoPageTitle,
  ElementChangesDataMode,
  ElementChangesDataModeLabel,
  ReadyStateLabel,
  type ElementChangesDataModeValue,
} from '../../constants';
import {
  elementChangesFormData,
  elementChangesFormDefinition,
  emptyElementChangesFormData,
  registerElementChangesDataSources,
} from '../../schemas';
import { demoSystemConfiguration } from '../../schemas/system-configuration';

@Component({
  selector: 'app-element-changes',
  imports: [JsonSchemaForm],
  templateUrl: './element-changes.html',
  styleUrl: './element-changes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DataSourceApi],
})
export class ElementChangesPage {
  constructor() {
    registerElementChangesDataSources(inject(DataSourceApi));
  }

  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly ElementChangesDataMode = ElementChangesDataMode;
  protected readonly ElementChangesDataModeLabel = ElementChangesDataModeLabel;
  protected readonly formDefinition = elementChangesFormDefinition;
  protected readonly emptyFormData = emptyElementChangesFormData;
  protected readonly initialFormData = elementChangesFormData;
  protected readonly systemConfiguration = demoSystemConfiguration;
  protected readonly dataMode = signal<ElementChangesDataModeValue>(ElementChangesDataMode.Empty);
  protected readonly isReady = signal(false);

  protected setDataMode(mode: ElementChangesDataModeValue): void {
    if (this.dataMode() === mode) {
      return;
    }

    this.isReady.set(false);
    this.dataMode.set(mode);
  }

  protected onFormReady(): void {
    this.isReady.set(true);
  }
}
