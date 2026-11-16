export const TranslatableType = {
  TranslationKey: 'TranslationKey',
  TranslationObject: 'TranslationObject',
} as const;

export type TranslatableType = (typeof TranslatableType)[keyof typeof TranslatableType];
