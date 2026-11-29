import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { JsonSchemaForm } from '@macrdona/json-schema-renderer-core';
import { DataSourceApi } from '@macrdona/json-schema-renderer-kit';
import { DemoDataMode, DemoPageTitle, ReadyStateKind, ReadyStateLabel } from '../../constants';
import {
  controlActionsFormData,
  controlActionsFormDefinition,
  emptyControlActionsFormData,
  registerControlActionsDataSources,
} from '../../schemas';
import { createDemoHostState } from '../../shared/demo-host';
import { DemoToolbar } from '../../shared/demo-toolbar/demo-toolbar';

@Component({
  selector: 'app-control-actions',
  imports: [JsonSchemaForm, DemoToolbar],
  templateUrl: './control-actions.html',
  styleUrl: './control-actions.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DataSourceApi],
})
export class ControlActionsPage {
  constructor() {
    registerControlActionsDataSources(inject(DataSourceApi));
  }

  readonly #host = createDemoHostState({ dataMode: DemoDataMode.Filled });

  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateKind = ReadyStateKind;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly testIdPrefix = 'control-actions';
  protected readonly formDefinition = controlActionsFormDefinition;
  protected readonly dataMode = this.#host.dataMode;
  protected readonly languageCode = this.#host.languageCode;
  protected readonly isReady = this.#host.isReady;
  protected readonly showHost = this.#host.showHost;
  protected readonly systemConfiguration = this.#host.systemConfiguration;
  protected readonly setDataMode = this.#host.setDataMode;
  protected readonly setLanguage = this.#host.setLanguage;
  protected readonly onFormReady = this.#host.onReady;
  protected readonly formData = computed(() =>
    this.dataMode() === DemoDataMode.Filled ? controlActionsFormData : emptyControlActionsFormData,
  );
}
