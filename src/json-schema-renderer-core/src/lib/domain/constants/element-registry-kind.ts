export const ElementRegistryKind = {
  Layout: 'layout',
  Content: 'content',
  FormControl: 'formControl',
  ViewControl: 'viewControl',
} as const;

export type ElementRegistryKind = (typeof ElementRegistryKind)[keyof typeof ElementRegistryKind];
