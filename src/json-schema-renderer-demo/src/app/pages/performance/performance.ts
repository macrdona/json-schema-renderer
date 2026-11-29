import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { JsonSchemaForm } from '@macrdona/json-schema-renderer-core';
import { DemoDataMode, DemoPageTitle, ReadyStateKind, ReadyStateLabel } from '../../constants';
import { emptyLongFormData, filledLongFormData, longFormDefinition } from '../../schemas';
import { createDemoHostState } from '../../shared/demo-host';
import { DemoToolbar } from '../../shared/demo-toolbar/demo-toolbar';

@Component({
  selector: 'app-performance',
  imports: [JsonSchemaForm, DemoToolbar],
  templateUrl: './performance.html',
  styleUrl: './performance.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PerformancePage {
  readonly #host = createDemoHostState();

  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateKind = ReadyStateKind;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly testIdPrefix = 'performance';
  protected readonly formDefinition = longFormDefinition;
  protected readonly dataMode = this.#host.dataMode;
  protected readonly languageCode = this.#host.languageCode;
  protected readonly isReady = this.#host.isReady;
  protected readonly showHost = this.#host.showHost;
  protected readonly systemConfiguration = this.#host.systemConfiguration;
  protected readonly setDataMode = this.#host.setDataMode;
  protected readonly setLanguage = this.#host.setLanguage;
  protected readonly onFormReady = this.#host.onReady;
  protected readonly formData = computed(() =>
    this.dataMode() === DemoDataMode.Filled ? filledLongFormData : emptyLongFormData,
  );
}
