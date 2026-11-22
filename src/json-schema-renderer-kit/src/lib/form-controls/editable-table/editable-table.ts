import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  CustomValidationError,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
  type Translatable,
} from '@macrdona/json-schema-renderer-core';
import {
  readOptionalTranslatable,
  readTableColumnOptions,
  readTranslatable,
  TableColumnOptionSchema,
  TranslatableOptionSchema,
  type KitChoice,
} from '../../shared';
import { AbstractKitFormControl, KitFormControlOption } from '../abstract';
import { TextInputType } from '../text-input/text-input-type';
import {
  assertEditableTableItemsSchema,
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
const NumberColumnWidth = '9.5rem';
const CheckboxColumnWidth = '4rem';
const MIN_COLUMNS = 1;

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
  propertyId: string;
  label: Translatable;
  kind: EditableTableColumn['kind'];
  inputType: TextInputType;
  step: string | null;
  choices: readonly KitChoice[];
  required: boolean;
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

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    required: [KitFormControlOption.Columns],
    properties: {
      columns: {
        type: JsonSchemaType.Array,
        minItems: MIN_COLUMNS,
        items: TableColumnOptionSchema,
      },
    },
    allOf: [
      {
        properties: {
          caption: TranslatableOptionSchema,
          addRowLabel: TranslatableOptionSchema,
        },
      },
    ],
  };

  protected readonly ActionsLabel = ActionsLabel;
  protected readonly RemoveRowLabel = RemoveRowLabel;
  protected readonly EmptyOptionLabel = EmptyOptionLabel;
  protected readonly EditableTableColumnKind = EditableTableColumnKind;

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
      const record = this.isPlainObject(row) ? row : {};
      return {
        cells: columns.map((column) => {
          const value = record[column.propertyId];
          return {
            propertyId: column.propertyId,
            label: column.label,
            kind: column.kind,
            inputType: column.inputType,
            step: column.step,
            choices: column.choices,
            required: column.required,
            inputId: this.cellInputId(rowIndex, column.propertyId),
            value: this.displayValue(value),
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

    assertEditableTableItemsSchema(
      this.schemaApi.getPropertySchema(controlId),
      this.schemaApi.getDataSchema(),
      controlId,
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

  protected onCellInput(rowIndex: number, propertyId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const column = this.columns().find((entry) => entry.propertyId === propertyId);
    if (
      column === undefined ||
      column.kind === EditableTableColumnKind.Checkbox ||
      column.kind === EditableTableColumnKind.Select
    ) {
      return;
    }

    const isEmpty = input.value === EmptyString;
    const isNumber = column.kind === EditableTableColumnKind.Number;
    if (isNumber && !isEmpty && !Number.isFinite(input.valueAsNumber)) {
      return;
    }

    const controlId = this.cellControlId(rowIndex, propertyId);
    this.formDataApi.markAsDirty(controlId);
    if (isEmpty) {
      this.formDataApi.clearValue(controlId);
    } else {
      this.formDataApi.updateValue(controlId, isNumber ? input.valueAsNumber : input.value);
    }

    this.activeCell.update((cell) => (cell === null ? null : { ...cell, edited: true }));
  }

  protected onCheckboxChange(rowIndex: number, propertyId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const controlId = this.cellControlId(rowIndex, propertyId);
    this.formDataApi.markAsDirty(controlId);
    this.formDataApi.updateValue(controlId, input.checked);
    this.activeCell.update((cell) => (cell === null ? null : { ...cell, edited: true }));
  }

  protected onSelectChange(rowIndex: number, propertyId: string, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const controlId = this.cellControlId(rowIndex, propertyId);
    this.formDataApi.markAsDirty(controlId);
    if (select.value.length === 0) {
      this.formDataApi.clearValue(controlId);
    } else {
      this.formDataApi.updateValue(controlId, select.value);
    }

    this.activeCell.update((cell) => (cell === null ? null : { ...cell, edited: true }));
  }

  protected columnWidth(column: EditableTableColumn): string | null {
    if (column.kind === EditableTableColumnKind.Number) {
      return NumberColumnWidth;
    }

    if (column.kind === EditableTableColumnKind.Checkbox) {
      return CheckboxColumnWidth;
    }

    return null;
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

  private displayValue(value: unknown): string {
    return value === null || value === undefined ? EmptyString : String(value);
  }

  private cellInputId(rowIndex: number, propertyId: string): string {
    return `${this.controlId()}-${propertyId}-${rowIndex}`;
  }

  private cellControlId(rowIndex: number, propertyId: string): string {
    return `${this.controlId()}${PropertyPathSeparator}${rowIndex}${PropertyPathSeparator}${propertyId}`;
  }

  private isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
