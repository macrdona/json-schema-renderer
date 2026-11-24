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

/**
 * Content element that displays an unordered list of items.
 *
 * Selector: `bullet-list`
 *
 * Options:
 * - `items` (required): the translatable items of the list, with at least one item
 *
 * Properties:
 * - `contentSelector` (public, static): the selector used in the UI schema, `bullet-list`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `items` (protected): a signal of the `items` option
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractCustomContent}
 */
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
