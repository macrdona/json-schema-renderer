import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomContent,
  JsonSchema,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import { readStringArray } from '../../shared';

const DEFAULT_ITEMS: readonly string[] = ['Option 1', 'Option 2'];

@Component({
  selector: 'jsr-bullet-list',
  templateUrl: './bullet-list.html',
  styleUrl: './bullet-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BulletList extends AbstractCustomContent {
  static readonly contentSelector = 'bullet-list';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      items: { type: JsonSchemaType.Array, items: { type: JsonSchemaType.String } },
    },
  };

  protected readonly items = computed(() =>
    readStringArray(this.uiElement().options, 'items', DEFAULT_ITEMS),
  );
}
