import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LanguageCode } from '@macrdona/json-schema-renderer-kit';
import {
  DemoDataMode,
  DemoDataModeLabel,
  DemoRenderMode,
  DemoRenderModeLabel,
  LanguageLabel,
  type DemoDataModeValue,
  type DemoRenderModeValue,
} from '../../constants';

@Component({
  selector: 'app-demo-toolbar',
  templateUrl: './demo-toolbar.html',
  styleUrl: './demo-toolbar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DemoToolbar {
  readonly testIdPrefix = input.required<string>();
  readonly dataMode = input.required<DemoDataModeValue>();
  readonly languageCode = input.required<LanguageCode>();
  readonly renderMode = input<DemoRenderModeValue | null>(null);
  readonly includeInvalid = input(false);

  readonly dataModeChange = output<DemoDataModeValue>();
  readonly languageChange = output<LanguageCode>();
  readonly renderModeChange = output<DemoRenderModeValue>();

  protected readonly DemoDataMode = DemoDataMode;
  protected readonly DemoDataModeLabel = DemoDataModeLabel;
  protected readonly DemoRenderMode = DemoRenderMode;
  protected readonly DemoRenderModeLabel = DemoRenderModeLabel;
  protected readonly LanguageCode = LanguageCode;
  protected readonly LanguageLabel = LanguageLabel;

  protected readonly dataModes = computed(() => {
    const modes: { value: DemoDataModeValue; label: string }[] = [
      { value: DemoDataMode.Empty, label: DemoDataModeLabel.Empty },
      { value: DemoDataMode.Filled, label: DemoDataModeLabel.Filled },
    ];
    if (this.includeInvalid()) {
      modes.push({ value: DemoDataMode.Invalid, label: DemoDataModeLabel.Invalid });
    }
    return modes;
  });

  protected dataTestId(mode: DemoDataModeValue): string {
    return `${this.testIdPrefix()}-${mode}`;
  }

  protected languageTestId(languageCode: LanguageCode): string {
    return `${this.testIdPrefix()}-language-${languageCode}`;
  }

  protected renderTestId(mode: DemoRenderModeValue): string {
    return `${this.testIdPrefix()}-${mode}`;
  }
}
