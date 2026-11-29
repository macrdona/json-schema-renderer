import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { JsonSchemaView } from '@macrdona/json-schema-renderer-core';
import { DemoDataMode, DemoPageTitle, ReadyStateKind, ReadyStateLabel } from '../../constants';
import {
  emptyViewControlsData,
  filledViewControlsData,
  viewControlsDefinition,
} from '../../schemas';
import { createDemoHostState } from '../../shared/demo-host';
import { DemoToolbar } from '../../shared/demo-toolbar/demo-toolbar';

@Component({
  selector: 'app-view-controls',
  imports: [JsonSchemaView, DemoToolbar],
  templateUrl: './view-controls.html',
  styleUrl: './view-controls.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewControlsPage {
  readonly #host = createDemoHostState();

  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateKind = ReadyStateKind;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly testIdPrefix = 'view-controls';
  protected readonly viewDefinition = viewControlsDefinition;
  protected readonly dataMode = this.#host.dataMode;
  protected readonly languageCode = this.#host.languageCode;
  protected readonly isReady = this.#host.isReady;
  protected readonly showHost = this.#host.showHost;
  protected readonly systemConfiguration = this.#host.systemConfiguration;
  protected readonly setDataMode = this.#host.setDataMode;
  protected readonly setLanguage = this.#host.setLanguage;
  protected readonly onViewReady = this.#host.onReady;
  protected readonly viewData = computed(() =>
    this.dataMode() === DemoDataMode.Filled ? filledViewControlsData : emptyViewControlsData,
  );
}
