import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormArray, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  AbstractCustomFormControl,
  CustomValidationError,
  FormValidationErrorKey,
  JsonSchema,
  JsonSchemaType,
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

@Component({
  selector: 'jsr-editable-table',
  imports: [ReactiveFormsModule],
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

  private readonly revision = signal(0);

  protected readonly ItemProperty = ItemProperty;

  protected readonly tableId = computed(() => this.uiElement().controlId);
  protected readonly errorId = computed(() => `${this.tableId()}-error`);
  protected readonly caption = computed(() =>
    readString(this.uiElement().options, 'caption', 'Sample rows. Edit any cell.'),
  );
  protected readonly form = computed(() => this.formDataApi.getForm());
  protected readonly rows = computed(() => {
    this.revision();
    return this.array().controls;
  });

  protected addRow(): void {
    this.formDataApi.addArrayValue(this.uiElement().controlId, { ...EmptyRow });
    this.revision.update((value) => value + 1);
  }

  protected removeRow(index: number): void {
    this.formDataApi.removeArrayValue(this.uiElement().controlId, index);
    this.revision.update((value) => value + 1);
  }

  protected cellInvalid(rowIndex: number, property: string): boolean {
    const row = this.array().at(rowIndex);
    if (!(row instanceof FormGroup)) {
      return false;
    }

    const control = row.get(property);
    return control?.errors != null;
  }

  protected cellErrors(rowIndex: number, property: string): CustomValidationError[] {
    const row = this.array().at(rowIndex);
    if (!(row instanceof FormGroup)) {
      return [];
    }

    const value = row.get(property)?.errors?.[FormValidationErrorKey.CustomValidationErrors];
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter(
      (entry): entry is CustomValidationError => entry instanceof CustomValidationError,
    );
  }

  private array(): FormArray {
    return this.formDataApi.getForm().get(this.uiElement().controlId) as FormArray;
  }
}
