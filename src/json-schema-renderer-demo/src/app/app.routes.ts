import { Routes } from '@angular/router';
import { DemoRoute } from './constants';
import { EmptyFormPage } from './pages/empty-form/empty-form';
import { LandingPage } from './pages/landing/landing';
import { PartialFormPage } from './pages/partial-form/partial-form';
import { ViewFormTogglePage } from './pages/view-form-toggle/view-form-toggle';

export const routes: Routes = [
  { path: DemoRoute.Landing, component: LandingPage },
  { path: DemoRoute.ViewFormToggle, component: ViewFormTogglePage },
  { path: DemoRoute.EmptyForm, component: EmptyFormPage },
  { path: DemoRoute.PartialForm, component: PartialFormPage },
  { path: '**', redirectTo: DemoRoute.Landing },
];
