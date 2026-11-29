export const DemoRoute = {
  Landing: '',
  FormControls: 'form-controls',
  ViewControls: 'view-controls',
  ElementChanges: 'element-changes',
  ControlActions: 'control-actions',
  DataSources: 'data-sources',
  FormValidation: 'form-validation',
  Performance: 'performance',
} as const;

export type DemoRoute = (typeof DemoRoute)[keyof typeof DemoRoute];

export const DemoRoutePath = {
  Landing: '/',
  FormControls: `/${DemoRoute.FormControls}`,
  ViewControls: `/${DemoRoute.ViewControls}`,
  ElementChanges: `/${DemoRoute.ElementChanges}`,
  ControlActions: `/${DemoRoute.ControlActions}`,
  DataSources: `/${DemoRoute.DataSources}`,
  FormValidation: `/${DemoRoute.FormValidation}`,
  Performance: `/${DemoRoute.Performance}`,
} as const;

export const DemoPageTitle = {
  App: 'JSON Schema Renderer',
  Landing: 'Demo showcase',
  FormControls: 'Form controls',
  ViewControls: 'View controls',
  ElementChanges: 'Element changes',
  ControlActions: 'Control actions',
  DataSources: 'Data sources',
  FormValidation: 'Form submission and validation',
  Performance: 'Performance',
} as const;

export const DemoNavLabel = {
  Landing: 'Home',
  FormControls: 'Form controls',
  ViewControls: 'View controls',
  ElementChanges: 'Element changes',
  ControlActions: 'Control actions',
  DataSources: 'Data sources',
  FormValidation: 'Submission',
  Performance: 'Performance',
} as const;
