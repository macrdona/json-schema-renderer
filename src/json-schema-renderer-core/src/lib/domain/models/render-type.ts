export const RenderType = {
  Form: 'form',
  View: 'view',
} as const;

export type RenderType = (typeof RenderType)[keyof typeof RenderType];
