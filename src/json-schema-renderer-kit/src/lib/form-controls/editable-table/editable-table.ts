import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  CustomValidationError,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import {
  assertTableItemsSchema,
  readOptionalTranslatable,
  readTableColumnOptions,
  readTranslatable,
  tableOptionsSchema,
  TableColumnAlign,
} from '../../shared';
import { formatDisplayValue, isPlainObject } from '../../validators/validator-utils';
import { AbstractKitFormControl, KitFormControlOption } from '../abstract';
import {
  CheckboxColumnWidth,
  createEmptyRow,
  EditableTableColumnKind,
  resolveEditableTableColumns,
  type EditableTableColumn,
} from './editable-table-column';

const PropertyPathSeparator = '.';
const EmptyString = '';
const ActionsLabel = 'Actions';
const RemoveRowLabel = 'Remove row';
const DefaultAddRowLabel = 'Add row';
const EmptyOptionLabel = 'No Selection';

type ActiveCell = { rowIndex: number; propertyId: string; edited: boolean };

type CellView = {
  invalid: boolean;
  errors: CustomValidationError[];
};

const EmptyCellView: CellView = {
  invalid: false,
  errors: [],
};

type ColumnCellView = {
  column: EditableTableColumn;
  inputId: string;
  value: string;
  checked: boolean;
  invalid: boolean;
  errors: CustomValidationError[];
};

type RowView = {
  cells: readonly ColumnCellView[];
};

@Component({
  selector: 'jsr-editable-table',
  imports: [TranslatePipe],
  templateUrl: './editable-table.html',
  styleUrl: './editable-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditableTable extends AbstractKitFormControl {
  static readonly controlSelector = 'editable-table';

  protected override readonly compatibleSchemaTypes = [JsonSchemaType.Array];

  readonly optionsSchema = tableOptionsSchema([KitFormControlOption.AddRowLabel]);

  protected readonly ActionsLabel = ActionsLabel;
  protected readonly RemoveRowLabel = RemoveRowLabel;
  protected readonly EmptyOptionLabel = EmptyOptionLabel;
  protected readonly CheckboxColumnWidth = CheckboxColumnWidth;
  protected readonly EditableTableColumnKind = EditableTableColumnKind;
  protected readonly TableColumnAlign = TableColumnAlign;

  protected readonly caption = computed(() =>
    readOptionalTranslatable(this.uiElement().options, KitFormControlOption.Caption),
  );
  protected readonly addRowLabel = computed(() =>
    readTranslatable(
      this.uiElement().options,
      KitFormControlOption.AddRowLabel,
      DefaultAddRowLabel,
    ),
  );
  protected readonly columns = computed(() =>
    resolveEditableTableColumns(
      this.schemaApi.getPropertySchema(this.controlId()),
      this.schemaApi.getDataSchema(),
      readTableColumnOptions(this.uiElement().options, KitFormControlOption.Columns),
    ),
  );
  protected readonly columnCount = computed(() => this.columns().length + 1);
  protected readonly rows = computed(() => {
    const value = this.controlValue();
    return Array.isArray(value) ? value : [];
  });
  private readonly activeCell = signal<ActiveCell | null>(null);
  protected readonly rowViews = computed((): readonly RowView[] => {
    this.controlSynced();
    const active = this.activeCell();
    const columns = this.columns();
    return this.rows().map((row, rowIndex) => {
      const record = isPlainObject(row) ? row : {};
      return {
        cells: columns.map((column) => {
          const value = record[column.propertyId];
          return {
            column,
            inputId: this.cellInputId(rowIndex, column.propertyId),
            value: formatDisplayValue(value),
            checked: value === true,
            ...this.cellView(rowIndex, column.propertyId, active),
          };
        }),
      };
    });
  });
  protected readonly tableErrors = computed(() => {
    this.controlSynced();
    const show = this.activeCell() === null && this.formDataApi.isTouched(this.controlId());
    return show ? this.controlErrors() : [];
  });
  protected readonly isTableInvalid = computed(() => this.tableErrors().length > 0);

  protected override validateSchemaTypeCompatibility(controlId: string): void {
    super.validateSchemaTypeCompatibility(controlId);

    assertTableItemsSchema(
      this.schemaApi.getPropertySchema(controlId),
      this.schemaApi.getDataSchema(),
      controlId,
      EditableTable.controlSelector,
      readTableColumnOptions(this.uiElement().options, KitFormControlOption.Columns).map(
        (column) => column.propertyId,
      ),
    );
  }

  protected override onFormSubmit(): void {
    this.touchAll();
  }

  protected addRow(): void {
    const controlId = this.controlId();
    this.formDataApi.markAsDirty(controlId);
    this.formDataApi.addArrayValue(controlId, createEmptyRow(this.columns()));
    this.syncTableTouched();
  }

  protected removeRow(index: number): void {
    const controlId = this.controlId();
    this.formDataApi.markAsDirty(controlId);
    this.formDataApi.removeArrayValue(controlId, index);
    this.syncTableTouched();
  }

  protected onCellInput(
    rowIndex: number,
    propertyId: string,
    kind: EditableTableColumnKind,
    event: Event,
  ): void {
    const input = event.target as HTMLInputElement;
    const isEmpty = input.value === EmptyString;
    const isNumber = kind === EditableTableColumnKind.Number;
    if (isNumber && !isEmpty && !Number.isFinite(input.valueAsNumber)) {
      return;
    }

    this.writeCell(
      rowIndex,
      propertyId,
      isEmpty ? undefined : isNumber ? input.valueAsNumber : input.value,
    );
  }

  protected onCheckboxChange(rowIndex: number, propertyId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    this.writeCell(rowIndex, propertyId, input.checked);
  }

  protected onSelectChange(rowIndex: number, propertyId: string, event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.writeCell(rowIndex, propertyId, select.value.length === 0 ? undefined : select.value);
  }

  protected onCellFocus(rowIndex: number, propertyId: string): void {
    this.untouch(this.cellControlId(rowIndex, propertyId));
    this.activeCell.set({ rowIndex, propertyId, edited: false });
  }

  protected onCellBlur(rowIndex: number, propertyId: string): void {
    this.touch(this.cellControlId(rowIndex, propertyId));
    this.activeCell.set(null);
    this.syncTableTouched();
  }

  private writeCell(rowIndex: number, propertyId: string, value: unknown | undefined): void {
    const controlId = this.cellControlId(rowIndex, propertyId);
    this.formDataApi.markAsDirty(controlId);
    if (value === undefined) {
      this.formDataApi.clearValue(controlId);
    } else {
      this.formDataApi.updateValue(controlId, value);
    }

    this.activeCell.update((cell) => (cell === null ? null : { ...cell, edited: true }));
  }

  private touchAll(): void {
    const columns = this.columns();
    for (let rowIndex = 0; rowIndex < this.rows().length; rowIndex++) {
      for (const column of columns) {
        this.touch(this.cellControlId(rowIndex, column.propertyId));
      }
    }

    this.touch(this.controlId());
    this.activeCell.update((cell) => (cell === null ? null : { ...cell, edited: false }));
  }

  private touch(controlId: string): void {
    if (!this.formDataApi.hasControl(controlId)) {
      return;
    }

    this.markControlTouched(controlId, true);
  }

  private untouch(controlId: string): void {
    if (!this.formDataApi.hasControl(controlId)) {
      return;
    }

    this.markControlUntouched(controlId, true);
  }

  private syncTableTouched(): void {
    if (this.activeCell() !== null) {
      return;
    }

    this.formDataApi.markAsTouched(this.controlId(), true);
  }

  private cellView(rowIndex: number, propertyId: string, active: ActiveCell | null): CellView {
    const controlId = this.cellControlId(rowIndex, propertyId);
    const editing =
      active !== null &&
      active.edited &&
      active.rowIndex === rowIndex &&
      active.propertyId === propertyId;
    if (
      editing ||
      !this.formDataApi.hasControl(controlId) ||
      !this.formDataApi.isTouched(controlId)
    ) {
      return EmptyCellView;
    }

    const errors = this.formDataApi.getErrors(controlId);
    return { invalid: errors.length > 0, errors };
  }

  private cellInputId(rowIndex: number, propertyId: string): string {
    return `${this.controlId()}-${propertyId}-${rowIndex}`;
  }

  private cellControlId(rowIndex: number, propertyId: string): string {
    return `${this.controlId()}${PropertyPathSeparator}${rowIndex}${PropertyPathSeparator}${propertyId}`;
  }
}
