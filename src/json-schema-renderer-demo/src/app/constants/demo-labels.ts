export const Theme = {
  Light: 'light',
  Dark: 'dark',
} as const;

export type Theme = (typeof Theme)[keyof typeof Theme];

export const ThemeLabel = {
  Light: 'Light',
  Dark: 'Dark',
} as const;

export const SectionMode = {
  View: 'view',
  Form: 'form',
} as const;

export type SectionMode = (typeof SectionMode)[keyof typeof SectionMode];

export const SectionActionLabel = {
  Edit: 'Edit',
  Done: 'Done',
} as const;

export const ToggleSectionId = {
  Profile: 'profile',
  Preferences: 'preferences',
  LineItems: 'line-items',
} as const;

export type ToggleSectionId = (typeof ToggleSectionId)[keyof typeof ToggleSectionId];

export const ToggleSectionTitle = {
  Profile: 'Profile',
  Preferences: 'Preferences',
  LineItems: 'Line items',
} as const;

export const ReadyStateLabel = {
  Loading: 'loading',
  Ready: 'ready',
} as const;

export const ElementChangesDataMode = {
  Empty: 'empty',
  Initial: 'initial',
} as const;

export type ElementChangesDataMode =
  (typeof ElementChangesDataMode)[keyof typeof ElementChangesDataMode];

export const ElementChangesDataModeLabel = {
  Empty: 'Empty data',
  Initial: 'Initial data',
} as const;
