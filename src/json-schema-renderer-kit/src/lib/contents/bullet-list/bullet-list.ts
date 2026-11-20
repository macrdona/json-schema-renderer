import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomContent,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
  TranslatableType,
  type Translatable,
} from '@macrdona/json-schema-renderer-core';
import { readTranslatableArray, TranslatableOptionSchema } from '../../shared';

const ItemsOption = 'items';
const DefaultItem = {
  Option1: 'Option 1',
  Option2: 'Option 2',
} as const;
const DEFAULT_ITEMS: readonly Translatable[] = [
  { type: TranslatableType.TranslationKey, translation: DefaultItem.Option1 },
  { type: TranslatableType.TranslationKey, translation: DefaultItem.Option2 },
];

@Component({
  selector: 'jsr-bullet-list',
  imports: [TranslatePipe],
  templateUrl: './bullet-list.html',
  styleUrl: './bullet-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BulletList extends AbstractCustomContent {
  static readonly contentSelector = 'bullet-list';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    allOf: [
      {
        properties: {
          items: {
            type: JsonSchemaType.Array,
            items: TranslatableOptionSchema,
          },
        },
      },
    ],
  };

  protected readonly items = computed(() =>
    readTranslatableArray(this.uiElement().options, ItemsOption, DEFAULT_ITEMS),
  );
}
