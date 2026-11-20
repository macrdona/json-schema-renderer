import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomContent,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
  type Translatable,
} from '@macrdona/json-schema-renderer-core';
import { readTranslatableArray, TranslatableOptionSchema } from '../../shared';

const ItemsOption = 'items';
const EMPTY_ITEMS: readonly Translatable[] = [];
const MIN_ITEMS = 1;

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
    required: [ItemsOption],
    allOf: [
      {
        properties: {
          items: {
            type: JsonSchemaType.Array,
            minItems: MIN_ITEMS,
            items: TranslatableOptionSchema,
          },
        },
      },
    ],
  };

  protected readonly items = computed(() =>
    readTranslatableArray(this.uiElement().options, ItemsOption, EMPTY_ITEMS),
  );
}
