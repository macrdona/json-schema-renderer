import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomFormControl,
  CustomValidationError,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import { readString } from '../../shared';

const ItemProperty = {
  Item: 'item',
  Quantity: 'quantity',
} as const;

const EmptyRow = {
  [ItemProperty.Item]: '',
  [ItemProperty.Quantity]: 1,
} as const;

const PropertyPathSeparator = '.';
const EmptyString = '';

@Component({
  selector: 'jsr-editable-table',
  imports: [TranslatePipe],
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

  protected readonly ItemProperty = ItemProperty;

  protected readonly tableId = computed(() => this.uiElement().controlId);
  protected readonly errorId = computed(() => `${this.tableId()}-error`);
  protected readonly caption = computed(() =>
    readString(this.uiElement().options, 'caption', 'Sample rows. Edit any cell.'),
  );
  protected readonly rows = computed(() => {
    const value = this.controlValue();
    return Array.isArray(value) ? value : [];
  });

  protected addRow(): void {
    this.formDataApi.addArrayValue(this.uiElement().controlId, { ...EmptyRow });
  }

  protected removeRow(index: number): void {
    this.formDataApi.removeArrayValue(this.uiElement().controlId, index);
  }

  protected cellInvalid(rowIndex: number, property: string): boolean {
    const controlId = this.cellControlId(rowIndex, property);
    if (!this.formDataApi.hasControl(controlId)) {
      return false;
    }

    return this.formDataApi.isInvalid(controlId) && this.formDataApi.isTouched(controlId);
  }

  protected cellErrors(rowIndex: number, property: string): CustomValidationError[] {
    if (!this.cellInvalid(rowIndex, property)) {
      return [];
    }

    return this.formDataApi.getErrors(this.cellControlId(rowIndex, property));
  }

  protected cellValue(rowIndex: number, property: string): string {
    const row = this.rows()[rowIndex];
    if (!this.isPlainObject(row)) {
      return EmptyString;
    }

    const value = row[property];
    return value === null || value === undefined ? EmptyString : String(value);
  }

  protected onCellInput(rowIndex: number, property: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const controlId = this.cellControlId(rowIndex, property);
    if (input.value.length === 0) {
      this.formDataApi.clearValue(controlId);
      return;
    }

    const value = property === ItemProperty.Quantity ? input.valueAsNumber : input.value;
    if (property === ItemProperty.Quantity && !Number.isFinite(value)) {
      return;
    }

    this.formDataApi.updateValue(controlId, value);
  }

  protected onCellBlur(rowIndex: number, property: string): void {
    const controlId = this.cellControlId(rowIndex, property);
    if (!this.formDataApi.hasControl(controlId)) {
      return;
    }

    this.formDataApi.markAsTouched(controlId);
  }

  private cellControlId(rowIndex: number, property: string): string {
    return `${this.uiElement().controlId}${PropertyPathSeparator}${rowIndex}${PropertyPathSeparator}${property}`;
  }

  private isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
