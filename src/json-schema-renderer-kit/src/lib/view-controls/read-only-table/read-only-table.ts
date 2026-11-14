import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomViewControl,
  JsonSchema,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import { readString } from '../../shared';

interface ReadOnlyRow {
  readonly name: string;
  readonly description: string;
  readonly quantity: number;
}

@Component({
  selector: 'jsr-read-only-table',
  templateUrl: './read-only-table.html',
  styleUrl: './read-only-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReadOnlyTable extends AbstractCustomViewControl {
  static readonly controlSelector = 'read-only-table';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      caption: { type: JsonSchemaType.String },
    },
  };

  protected readonly rows: readonly ReadOnlyRow[] = [
    { name: 'Option 1', description: 'Sample value', quantity: 2 },
    { name: 'Option 2', description: 'Sample value', quantity: 1 },
  ];

  protected readonly caption = computed(() =>
    readString(this.uiElement().options, 'caption', 'Sample rows.'),
  );
}
