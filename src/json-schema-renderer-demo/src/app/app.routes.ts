import { Routes } from '@angular/router';
import { DemoRoute } from './constants';
import { ControlActionsPage } from './pages/control-actions/control-actions';
import { DataSourcesPage } from './pages/data-sources/data-sources';
import { ElementChangesPage } from './pages/element-changes/element-changes';
import { EmptyFormPage } from './pages/empty-form/empty-form';
import { FormValidationPage } from './pages/form-validation/form-validation';
import { LandingPage } from './pages/landing/landing';
import { PartialFormPage } from './pages/partial-form/partial-form';
import { TranslationsPage } from './pages/translations/translations';
import { ViewFormTogglePage } from './pages/view-form-toggle/view-form-toggle';

export const routes: Routes = [
  { path: DemoRoute.Landing, component: LandingPage },
  { path: DemoRoute.ViewFormToggle, component: ViewFormTogglePage },
  { path: DemoRoute.EmptyForm, component: EmptyFormPage },
  { path: DemoRoute.PartialForm, component: PartialFormPage },
  { path: DemoRoute.ControlActions, component: ControlActionsPage },
  { path: DemoRoute.ElementChanges, component: ElementChangesPage },
  { path: DemoRoute.DataSources, component: DataSourcesPage },
  { path: DemoRoute.FormValidation, component: FormValidationPage },
  { path: DemoRoute.Translations, component: TranslationsPage },
  { path: '**', redirectTo: DemoRoute.Landing },
];
