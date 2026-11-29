import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { JsonSchemaForm, JsonSchemaView } from '@macrdona/json-schema-renderer-core';
import { DataSourceApi, LanguageCode } from '@macrdona/json-schema-renderer-kit';
import {
  DemoDataMode,
  DemoPageTitle,
  DemoRenderMode,
  ReadyStateKind,
  ReadyStateLabel,
  type DemoDataModeValue,
  type DemoRenderModeValue,
} from '../../constants';
import {
  elementChangesFormData,
  elementChangesFormDefinition,
  elementChangesViewDefinition,
  emptyElementChangesFormData,
  emptyElementChangesViewData,
  filledElementChangesViewData,
  registerElementChangesDataSources,
} from '../../schemas';
import { createDemoHostState, recreateHost } from '../../shared/demo-host';
import { DemoToolbar } from '../../shared/demo-toolbar/demo-toolbar';

@Component({
  selector: 'app-element-changes',
  imports: [JsonSchemaForm, JsonSchemaView, DemoToolbar],
  templateUrl: './element-changes.html',
  styleUrl: './element-changes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DataSourceApi],
})
export class ElementChangesPage {
  constructor() {
    registerElementChangesDataSources(inject(DataSourceApi));
  }

  readonly #host = createDemoHostState();
  readonly #renderMode = signal<DemoRenderModeValue>(DemoRenderMode.Form);

  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly DemoRenderMode = DemoRenderMode;
  protected readonly ReadyStateKind = ReadyStateKind;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly testIdPrefix = 'element-changes';
  protected readonly formDefinition = elementChangesFormDefinition;
  protected readonly viewDefinition = elementChangesViewDefinition;
  protected readonly dataMode = this.#host.dataMode;
  protected readonly languageCode = this.#host.languageCode;
  protected readonly isReady = this.#host.isReady;
  protected readonly showHost = this.#host.showHost;
  protected readonly systemConfiguration = this.#host.systemConfiguration;
  protected readonly renderMode = this.#renderMode;
  protected readonly formData = computed(() =>
    this.dataMode() === DemoDataMode.Filled ? elementChangesFormData : emptyElementChangesFormData,
  );
  protected readonly viewData = computed(() =>
    this.dataMode() === DemoDataMode.Filled
      ? filledElementChangesViewData
      : emptyElementChangesViewData,
  );

  protected setDataMode(mode: DemoDataModeValue): void {
    this.#host.setDataMode(mode);
  }

  protected setLanguage(languageCode: LanguageCode): void {
    this.#host.setLanguage(languageCode);
  }

  protected setRenderMode(mode: DemoRenderModeValue): void {
    if (this.#renderMode() === mode) {
      return;
    }

    this.#renderMode.set(mode);
    recreateHost(this.isReady, this.showHost);
  }

  protected onReady(): void {
    this.#host.onReady();
  }
}
