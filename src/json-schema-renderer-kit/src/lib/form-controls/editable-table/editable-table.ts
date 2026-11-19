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

type ItemProperty = (typeof ItemProperty)[keyof typeof ItemProperty];

const EmptyRow = {
  [ItemProperty.Item]: '',
  [ItemProperty.Quantity]: 1,
} as const;

const PropertyPathSeparator = '.';
const EmptyString = '';

type CellView = {
  invalid: boolean;
  errors: CustomValidationError[];
};

const EmptyCellView: CellView = {
  invalid: false,
  errors: [],
};

type CellStates = Readonly<Record<ItemProperty, CellView>>;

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
  protected readonly isControlDisabled = computed(() => {
    this.controlSynced();
    return this.formDataApi.isDisabled(this.uiElement().controlId);
  });
  protected readonly rows = computed(() => {
    const value = this.controlValue();
    return Array.isArray(value) ? value : [];
  });
  private readonly cellStates = computed(() => {
    this.controlSynced();
    return this.rows().map((_, index) => ({
      [ItemProperty.Item]: this.readCellView(index, ItemProperty.Item),
      [ItemProperty.Quantity]: this.readCellView(index, ItemProperty.Quantity),
    }));
  });
  protected readonly rowViews = computed(() => {
    const states = this.cellStates();
    return this.rows().map((row, index) => {
      const record = this.isPlainObject(row) ? row : {};
      const cellState = states[index];
      return {
        itemValue: this.displayValue(record[ItemProperty.Item]),
        quantityValue: this.displayValue(record[ItemProperty.Quantity]),
        item: cellState?.[ItemProperty.Item] ?? EmptyCellView,
        quantity: cellState?.[ItemProperty.Quantity] ?? EmptyCellView,
      };
    });
  });

  protected addRow(): void {
    this.formDataApi.addArrayValue(this.uiElement().controlId, { ...EmptyRow });
  }

  protected removeRow(index: number): void {
    this.formDataApi.removeArrayValue(this.uiElement().controlId, index);
  }

  protected onCellInput(rowIndex: number, property: ItemProperty, event: Event): void {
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

  protected onCellBlur(rowIndex: number, property: ItemProperty): void {
    const controlId = this.cellControlId(rowIndex, property);
    if (!this.formDataApi.hasControl(controlId)) {
      return;
    }

    this.formDataApi.markAsTouched(controlId);
  }

  private readCellView(rowIndex: number, property: ItemProperty): CellView {
    const controlId = this.cellControlId(rowIndex, property);
    if (!this.formDataApi.hasControl(controlId)) {
      return EmptyCellView;
    }

    const invalid = this.formDataApi.isInvalid(controlId) && this.formDataApi.isTouched(controlId);
    return {
      invalid,
      errors: invalid ? this.formDataApi.getErrors(controlId) : [],
    };
  }

  private displayValue(value: unknown): string {
    return value === null || value === undefined ? EmptyString : String(value);
  }

  private cellControlId(rowIndex: number, property: ItemProperty): string {
    return `${this.uiElement().controlId}${PropertyPathSeparator}${rowIndex}${PropertyPathSeparator}${property}`;
  }

  private isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
