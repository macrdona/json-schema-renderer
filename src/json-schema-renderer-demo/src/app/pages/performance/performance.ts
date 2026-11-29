import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { JsonSchemaForm } from '@macrdona/json-schema-renderer-core';
import { DataSourceApi, LanguageCode } from '@macrdona/json-schema-renderer-kit';
import {
  DemoDataMode,
  DemoPageTitle,
  ReadyStateKind,
  ReadyStateLabel,
  type DemoDataModeValue,
} from '../../constants';
import { longFormInstances, registerLongFormDataSources } from '../../schemas';
import { createDemoHostState } from '../../shared/demo-host';
import { DemoToolbar } from '../../shared/demo-toolbar/demo-toolbar';

@Component({
  selector: 'app-performance',
  imports: [JsonSchemaForm, DemoToolbar],
  templateUrl: './performance.html',
  styleUrl: './performance.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DataSourceApi],
})
export class PerformancePage {
  constructor() {
    registerLongFormDataSources(inject(DataSourceApi));
  }

  readonly #host = createDemoHostState({ enableFormDataValidation: true });
  readonly #readyCount = signal(0);

  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateKind = ReadyStateKind;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly testIdPrefix = 'performance';
  protected readonly dataMode = this.#host.dataMode;
  protected readonly languageCode = this.#host.languageCode;
  protected readonly isReady = computed(() => this.#readyCount() === longFormInstances.length);
  protected readonly showHost = this.#host.showHost;
  protected readonly systemConfiguration = this.#host.systemConfiguration;
  protected readonly forms = computed(() =>
    longFormInstances.map((instance, index) => ({
      id: instance.id,
      testId: `${this.testIdPrefix}-form-${index + 1}`,
      definition: instance.definition,
      data: this.dataMode() === DemoDataMode.Filled ? instance.filledData : instance.emptyData,
    })),
  );

  protected setDataMode(mode: DemoDataModeValue): void {
    if (this.dataMode() === mode) {
      return;
    }

    this.#readyCount.set(0);
    this.#host.setDataMode(mode);
  }

  protected setLanguage(languageCode: LanguageCode): void {
    if (this.languageCode() === languageCode) {
      return;
    }

    this.#readyCount.set(0);
    this.#host.setLanguage(languageCode);
  }

  protected onFormReady(): void {
    this.#readyCount.update((count) => count + 1);
  }
}
