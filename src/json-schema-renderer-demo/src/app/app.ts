import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  DemoNavLabel,
  DemoPageTitle,
  DemoRoutePath,
  Theme,
  ThemeLabel,
  type ThemeValue,
} from './constants';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly Theme = Theme;
  protected readonly ThemeLabel = ThemeLabel;
  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly DemoRoutePath = DemoRoutePath;
  protected readonly DemoNavLabel = DemoNavLabel;
  protected readonly theme = signal<ThemeValue>(Theme.Light);

  protected readonly navItems = [
    { label: DemoNavLabel.Landing, path: DemoRoutePath.Landing },
    { label: DemoNavLabel.ViewFormToggle, path: DemoRoutePath.ViewFormToggle },
    { label: DemoNavLabel.EmptyForm, path: DemoRoutePath.EmptyForm },
    { label: DemoNavLabel.PartialForm, path: DemoRoutePath.PartialForm },
    { label: DemoNavLabel.ControlActions, path: DemoRoutePath.ControlActions },
    { label: DemoNavLabel.ElementChanges, path: DemoRoutePath.ElementChanges },
    { label: DemoNavLabel.DataSources, path: DemoRoutePath.DataSources },
    { label: DemoNavLabel.FormValidation, path: DemoRoutePath.FormValidation },
    { label: DemoNavLabel.Translations, path: DemoRoutePath.Translations },
  ] as const;

  protected setTheme(theme: ThemeValue): void {
    this.theme.set(theme);
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-bs-theme', theme);
  }
}
