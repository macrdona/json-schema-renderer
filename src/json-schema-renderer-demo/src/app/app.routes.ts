import { Routes } from '@angular/router';
import { DemoRoute } from './constants';
import { ControlActionsPage } from './pages/control-actions/control-actions';
import { DataSourcesPage } from './pages/data-sources/data-sources';
import { ElementChangesPage } from './pages/element-changes/element-changes';
import { FormControlsPage } from './pages/form-controls/form-controls';
import { FormValidationPage } from './pages/form-validation/form-validation';
import { LandingPage } from './pages/landing/landing';
import { PerformancePage } from './pages/performance/performance';
import { ViewControlsPage } from './pages/view-controls/view-controls';

export const routes: Routes = [
  { path: DemoRoute.Landing, component: LandingPage },
  { path: DemoRoute.FormControls, component: FormControlsPage },
  { path: DemoRoute.ViewControls, component: ViewControlsPage },
  { path: DemoRoute.ElementChanges, component: ElementChangesPage },
  { path: DemoRoute.ControlActions, component: ControlActionsPage },
  { path: DemoRoute.DataSources, component: DataSourcesPage },
  { path: DemoRoute.FormValidation, component: FormValidationPage },
  { path: DemoRoute.Performance, component: PerformancePage },
  { path: '**', redirectTo: DemoRoute.Landing },
];
