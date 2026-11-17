import { inject, Injectable } from '@angular/core';
import { TranslatableType } from '../../constants';
import { type Translatable } from '../../models';

const EmptyString = '';

@Injectable({
  providedIn: 'root',
  useFactory: () => inject(DefaultTranslationService),
})
export abstract class TranslationService {
  abstract resolve(translatable: Translatable, languageCode: string): string;
}

@Injectable({ providedIn: 'root' })
export class DefaultTranslationService extends TranslationService {
  override resolve(translatable: Translatable, languageCode: string): string {
    if (translatable.type === TranslatableType.TranslationKey) {
      return translatable.translation;
    }

    const localized = translatable.translation[languageCode];
    return typeof localized === 'string' ? localized : EmptyString;
  }
}
