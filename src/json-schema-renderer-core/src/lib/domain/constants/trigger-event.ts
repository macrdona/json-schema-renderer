export const TriggerEvent = {
  OnInit: 'onInit',
  OnChange: 'onChange',
  Always: 'always',
} as const;

export type TriggerEvent = (typeof TriggerEvent)[keyof typeof TriggerEvent];
