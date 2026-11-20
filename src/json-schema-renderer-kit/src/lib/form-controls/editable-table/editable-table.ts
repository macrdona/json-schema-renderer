import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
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
const CellBlurred = true;
const CellFocused = false;

type CellView = {
  invalid: boolean;
  errors: CustomValidationError[];
};

const EmptyCellView: CellView = {
  invalid: false,
  errors: [],
};

type CellStates = Readonly<Record<ItemProperty, CellView>>;

const EmptyCellStates: CellStates = {
  [ItemProperty.Item]: EmptyCellView,
  [ItemProperty.Quantity]: EmptyCellView,
};

type CellBlurredStates = Readonly<Record<ItemProperty, boolean>>;

const EmptyCellBlurredStates: CellBlurredStates = {
  [ItemProperty.Item]: CellBlurred,
  [ItemProperty.Quantity]: CellBlurred,
};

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
  private readonly cellViews = signal<readonly CellStates[]>([]);
  private readonly cellBlurred = signal<readonly CellBlurredStates[]>([]);
  protected readonly rowViews = computed(() => {
    this.controlSynced();
    const views = this.cellViews();
    const showTouchedCells =
      this.formDataApi.isTouched(this.uiElement().controlId) && this.areAllCellsTouched();
    return this.rows().map((row, index) => {
      const record = this.isPlainObject(row) ? row : {};
      const cellState = views[index] ?? EmptyCellStates;
      return {
        itemValue: this.displayValue(record[ItemProperty.Item]),
        quantityValue: this.displayValue(record[ItemProperty.Quantity]),
        item: this.resolveCellView(
          index,
          ItemProperty.Item,
          cellState[ItemProperty.Item],
          showTouchedCells,
        ),
        quantity: this.resolveCellView(
          index,
          ItemProperty.Quantity,
          cellState[ItemProperty.Quantity],
          showTouchedCells,
        ),
      };
    });
  });
  private readonly areAllCellsBlurred = computed(() =>
    this.cellBlurredStates().every(
      (row) => row[ItemProperty.Item] === CellBlurred && row[ItemProperty.Quantity] === CellBlurred,
    ),
  );
  protected readonly tableErrors = computed(() => {
    this.controlSynced();
    return this.resolveTableErrors();
  });
  protected readonly isTableInvalid = computed(() => this.tableErrors().length > 0);

  protected addRow(): void {
    this.formDataApi.addArrayValue(this.uiElement().controlId, { ...EmptyRow });
    this.syncTableTouched();
  }

  protected removeRow(index: number): void {
    this.formDataApi.removeArrayValue(this.uiElement().controlId, index);
    this.cellViews.update((views) => views.filter((_, rowIndex) => rowIndex !== index));
    this.cellBlurred.update((states) => states.filter((_, rowIndex) => rowIndex !== index));
    this.syncTableTouched();
  }

  protected onCellInput(rowIndex: number, property: ItemProperty, event: Event): void {
    const input = event.target as HTMLInputElement;
    const controlId = this.cellControlId(rowIndex, property);
    if (input.value.length === 0) {
      this.formDataApi.clearValue(controlId);
      this.clearCellView(rowIndex, property);
      return;
    }

    const value = property === ItemProperty.Quantity ? input.valueAsNumber : input.value;
    if (property === ItemProperty.Quantity && !Number.isFinite(value)) {
      return;
    }

    this.formDataApi.updateValue(controlId, value);
    this.clearCellView(rowIndex, property);
  }

  protected onCellFocus(rowIndex: number, property: ItemProperty): void {
    this.setCellBlurred(rowIndex, property, CellFocused);
  }

  protected onCellBlur(rowIndex: number, property: ItemProperty): void {
    const controlId = this.cellControlId(rowIndex, property);
    if (this.formDataApi.hasControl(controlId)) {
      this.formDataApi.markAsUntouched(controlId, true);
      this.formDataApi.markAsTouched(controlId, true);
      this.writeCellView(rowIndex, property);
    }

    this.setCellBlurred(rowIndex, property, CellBlurred);
    this.syncTableTouched();
  }

  private resolveTableErrors(): CustomValidationError[] {
    if (!this.areAllCellsBlurred()) {
      return [];
    }

    const controlId = this.uiElement().controlId;
    if (!this.formDataApi.isTouched(controlId) || !this.formDataApi.isInvalid(controlId)) {
      return [];
    }

    return this.formDataApi.getErrors(controlId);
  }

  private syncTableTouched(): void {
    if (!this.areAllCellsBlurred()) {
      return;
    }

    this.formDataApi.markAsTouched(this.uiElement().controlId, true);
  }

  private cellBlurredStates(): CellBlurredStates[] {
    const count = this.rows().length;
    const current = this.cellBlurred();
    return Array.from(
      { length: count },
      (_, index) => current[index] ?? { ...EmptyCellBlurredStates },
    );
  }

  private setCellBlurred(rowIndex: number, property: ItemProperty, blurred: boolean): void {
    this.cellBlurred.set(
      this.cellBlurredStates().map((row, index) =>
        index === rowIndex ? { ...row, [property]: blurred } : row,
      ),
    );
  }

  private clearCellView(rowIndex: number, property: ItemProperty): void {
    this.patchCellView(rowIndex, property, EmptyCellView);
  }

  private areAllCellsTouched(): boolean {
    return this.rows().every(
      (_, rowIndex) =>
        this.isCellTouched(rowIndex, ItemProperty.Item) &&
        this.isCellTouched(rowIndex, ItemProperty.Quantity),
    );
  }

  private isCellTouched(rowIndex: number, property: ItemProperty): boolean {
    const controlId = this.cellControlId(rowIndex, property);
    return this.formDataApi.hasControl(controlId) && this.formDataApi.isTouched(controlId);
  }

  private isCellBlurred(rowIndex: number, property: ItemProperty): boolean {
    return this.cellBlurredStates()[rowIndex][property] === CellBlurred;
  }

  private resolveCellView(
    rowIndex: number,
    property: ItemProperty,
    cached: CellView,
    showTouchedCells: boolean,
  ): CellView {
    if (showTouchedCells && this.isCellBlurred(rowIndex, property)) {
      return this.readCellView(rowIndex, property);
    }

    return cached;
  }

  private writeCellView(rowIndex: number, property: ItemProperty): void {
    this.patchCellView(rowIndex, property, this.readCellView(rowIndex, property));
  }

  private patchCellView(rowIndex: number, property: ItemProperty, view: CellView): void {
    this.cellViews.update((views) => {
      const next = views.map((row) => ({ ...row }));
      while (next.length <= rowIndex) {
        next.push({ ...EmptyCellStates });
      }

      next[rowIndex] = {
        ...next[rowIndex],
        [property]: view,
      };
      return next;
    });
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
