export const ElementChange = {
  Hidden: 'hidden',
  ValueChanged: 'valueChanged',
} as const;

export type ElementChange = (typeof ElementChange)[keyof typeof ElementChange];

export const ElementChangePayloadKey = {
  Value: 'value',
} as const;

export type ElementChangePayloadKey =
  (typeof ElementChangePayloadKey)[keyof typeof ElementChangePayloadKey];
