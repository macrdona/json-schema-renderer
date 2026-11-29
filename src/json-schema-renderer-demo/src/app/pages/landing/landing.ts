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
      title: DemoNavLabel.FormControls,
      description:
        'Every form control, content, and nested layout. Switch empty or filled data and language.',
      path: DemoRoutePath.FormControls,
    },
    {
      title: DemoNavLabel.ViewControls,
      description:
        'Every view control, content, and nested layout. Switch empty or filled data and language.',
      path: DemoRoutePath.ViewControls,
    },
    {
      title: DemoNavLabel.ElementChanges,
      description:
        'Hidden and disabled element changes on form and view controls, with empty or filled data.',
      path: DemoRoutePath.ElementChanges,
    },
    {
      title: DemoNavLabel.ControlActions,
      description:
        'setValue, clearValue, copyValue, disable, and enable. Prefer element changes to disable.',
      path: DemoRoutePath.ControlActions,
    },
    {
      title: DemoNavLabel.DataSources,
      description: 'Async, enum, and multi data sources, plus hide and reload option changes.',
      path: DemoRoutePath.DataSources,
    },
    {
      title: DemoNavLabel.FormValidation,
      description:
        'Empty, invalid, and valid data; kit validators; and external validation errors.',
      path: DemoRoutePath.FormValidation,
    },
    {
      title: DemoNavLabel.Performance,
      description:
        'Two long forms that exercise every kit form control and validator, used to measure render time and memory.',
      path: DemoRoutePath.Performance,
    },
  ] as const;
}
