import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  AbstractCustomFormControl,
  JsonSchema,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import { readString } from '../../shared';

interface EditableRow {
  readonly id: number;
  readonly item: string;
  readonly quantity: number;
}

@Component({
  selector: 'jsr-editable-table',
  templateUrl: './editable-table.html',
  styleUrl: './editable-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditableTable extends AbstractCustomFormControl {
  static readonly controlSelector = 'editable-table';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      caption: { type: JsonSchemaType.String },
    },
  };

  protected readonly rows = signal<readonly EditableRow[]>([
    { id: 1, item: 'Option 1', quantity: 2 },
    { id: 2, item: 'Option 2', quantity: 1 },
  ]);

  protected readonly tableId = computed(() => this.uiElement().controlId);
  protected readonly caption = computed(() =>
    readString(this.uiElement().options, 'caption', 'Sample rows. Edit any cell.'),
  );

  private nextRowId = 3;

  protected addRow(): void {
    const id = this.nextRowId++;
    this.rows.update((rows) => [...rows, { id, item: '', quantity: 1 }]);
  }

  protected removeRow(id: number): void {
    this.rows.update((rows) => rows.filter((row) => row.id !== id));
  }
}
