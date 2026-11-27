export const ElementChange = {
  Hidden: 'hidden',
  Disabled: 'disabled',
  LoadChoices: 'loadChoices',
  ValueChanged: 'valueChanged',
} as const;

export type ElementChange = (typeof ElementChange)[keyof typeof ElementChange];

export const ElementChangePayloadKey = {
  PropertyId: 'propertyId',
  Value: 'value',
} as const;

export type ElementChangePayloadKey =
  (typeof ElementChangePayloadKey)[keyof typeof ElementChangePayloadKey];
