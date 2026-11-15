export const DemoRoute = {
  Landing: '',
  ViewFormToggle: 'view-form-toggle',
  EmptyForm: 'empty-form',
  PartialForm: 'partial-form',
  ControlActions: 'control-actions',
} as const;

export type DemoRoute = (typeof DemoRoute)[keyof typeof DemoRoute];

export const DemoRoutePath = {
  Landing: '/',
  ViewFormToggle: `/${DemoRoute.ViewFormToggle}`,
  EmptyForm: `/${DemoRoute.EmptyForm}`,
  PartialForm: `/${DemoRoute.PartialForm}`,
  ControlActions: `/${DemoRoute.ControlActions}`,
} as const;

export const DemoPageTitle = {
  App: 'JSON Schema Renderer',
  Landing: 'Demo showcase',
  ViewFormToggle: 'View and form toggle',
  EmptyForm: 'Empty form',
  PartialForm: 'Partial form',
  ControlActions: 'Control actions',
} as const;

export const DemoNavLabel = {
  Landing: 'Home',
  ViewFormToggle: 'View / Form toggle',
  EmptyForm: 'Empty form',
  PartialForm: 'Partial form',
  ControlActions: 'Control actions',
} as const;
