export const ValidationFormat = {
  Email: 'email',
  Url: 'url',
  Phone: 'phone',
  UsPhone: 'us-phone',
} as const;

export type ValidationFormat = (typeof ValidationFormat)[keyof typeof ValidationFormat];
