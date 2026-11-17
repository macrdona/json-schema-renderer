import { TranslatableType } from '../constants/translatable-type';

export type TranslationKey = {
  type: typeof TranslatableType.TranslationKey;
  translation: string;
};

export type TranslationObject = {
  type: typeof TranslatableType.TranslationObject;
  translation: Record<string, string>;
};

export type Translatable = TranslationKey | TranslationObject;
