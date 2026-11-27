import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DemoNavLabel, DemoPageTitle, DemoRoutePath } from '../../constants';

@Component({
  selector: 'app-landing',
  imports: [RouterLink],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingPage {
  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly DemoRoutePath = DemoRoutePath;
  protected readonly cards = [
    {
      title: DemoNavLabel.ViewFormToggle,
      description: 'Switch three independent sections between view and form with Edit.',
      path: DemoRoutePath.ViewFormToggle,
    },
    {
      title: DemoNavLabel.EmptyForm,
      description: 'A nested layout with every edit control and no starting data.',
      path: DemoRoutePath.EmptyForm,
    },
    {
      title: DemoNavLabel.PartialForm,
      description: 'The same complex form with only some fields prefilled.',
      path: DemoRoutePath.PartialForm,
    },
    {
      title: DemoNavLabel.ControlActions,
      description:
        'Drive setValue, clearValue, copyValue, disable, and enable from the view model.',
      path: DemoRoutePath.ControlActions,
    },
    {
      title: DemoNavLabel.ElementChanges,
      description:
        'Hide and disable controls, hide nested layouts, and reload dropdown choices with valueChanged.',
      path: DemoRoutePath.ElementChanges,
    },
    {
      title: DemoNavLabel.DataSources,
      description: 'Load choices from async, enum, and multi data sources.',
      path: DemoRoutePath.DataSources,
    },
    {
      title: DemoNavLabel.FormValidation,
      description: 'Exercise kit validators, external errors, and inspect form submit results.',
      path: DemoRoutePath.FormValidation,
    },
    {
      title: DemoNavLabel.Translations,
      description: 'Switch language to showcase localized kit validator messages.',
      path: DemoRoutePath.Translations,
    },
  ] as const;
}
