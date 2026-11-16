export const LanguageCode = {
  English: 'en',
  Spanish: 'es',
} as const;

export type LanguageCode = (typeof LanguageCode)[keyof typeof LanguageCode];
