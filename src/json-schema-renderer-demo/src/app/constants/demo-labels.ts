export const Theme = {
  Light: 'light',
  Dark: 'dark',
} as const;

export type Theme = (typeof Theme)[keyof typeof Theme];

export const ThemeLabel = {
  Light: 'Light',
  Dark: 'Dark',
} as const;

export const DemoDataMode = {
  Empty: 'empty',
  Filled: 'filled',
  Invalid: 'invalid',
} as const;

export type DemoDataMode = (typeof DemoDataMode)[keyof typeof DemoDataMode];

export const DemoDataModeLabel = {
  Empty: 'Empty data',
  Filled: 'Filled data',
  Invalid: 'Invalid data',
} as const;

export const DemoRenderMode = {
  Form: 'form',
  View: 'view',
} as const;

export type DemoRenderMode = (typeof DemoRenderMode)[keyof typeof DemoRenderMode];

export const DemoRenderModeLabel = {
  Form: 'Form controls',
  View: 'View controls',
} as const;

export const LanguageLabel = {
  English: 'English',
  Spanish: 'Español',
} as const;

export const ReadyStateLabel = {
  Loading: 'loading',
  Ready: 'ready',
} as const;

export const ReadyStateKind = {
  Form: 'Form state',
  View: 'View state',
} as const;
