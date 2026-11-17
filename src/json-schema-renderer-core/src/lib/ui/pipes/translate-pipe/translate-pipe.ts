import { inject, Pipe, PipeTransform } from '@angular/core';
import { type Translatable } from '../../../domain/models';
import { TranslationService } from '../../../domain/services';

@Pipe({
  name: 'translate',
})
export class TranslatePipe implements PipeTransform {
  private readonly translationService = inject(TranslationService);

  transform(value: Translatable | null | undefined, languageCode: string): string {
    if (value == null) {
      return '';
    }

    return this.translationService.resolve(value, languageCode);
  }
}
