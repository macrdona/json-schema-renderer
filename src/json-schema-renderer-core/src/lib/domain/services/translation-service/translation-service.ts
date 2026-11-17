import { inject, Injectable } from '@angular/core';
import { TranslatableType } from '../../constants';
import { JsonSchemaRendererError, type Translatable } from '../../models';

const MissingTranslationMessage = (languageCode: string): string =>
  `No translation found for language code "${languageCode}".`;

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
    if (typeof localized === 'string') {
      return localized;
    }

    throw new JsonSchemaRendererError(MissingTranslationMessage(languageCode));
  }
}
