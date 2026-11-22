import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { JsonSchemaType, TranslatePipe } from '@macrdona/json-schema-renderer-core';
import {
  assertTableItemsSchema,
  readOptionalTranslatable,
  readTableColumnOptions,
  requireTableColumns,
  tableOptionsSchema,
  TableColumnAlign,
} from '../../shared';
import { formatDisplayValue, isPlainObject } from '../../validators/validator-utils';
import { AbstractKitViewControl } from '../abstract';

const CaptionOption = 'caption';
const ColumnsOption = 'columns';

type CellView = {
  value: string;
  align: TableColumnAlign;
  isRowHeader: boolean;
};

type RowView = {
  cells: readonly CellView[];
};

@Component({
  selector: 'jsr-read-only-table',
  imports: [TranslatePipe],
  templateUrl: './read-only-table.html',
  styleUrl: './read-only-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReadOnlyTable extends AbstractKitViewControl {
  static readonly controlSelector = 'read-only-table';

  protected override readonly compatibleSchemaTypes = [JsonSchemaType.Array];

  readonly optionsSchema = tableOptionsSchema();

  protected readonly TableColumnAlign = TableColumnAlign;

  protected readonly caption = computed(() =>
    readOptionalTranslatable(this.uiElement().options, CaptionOption),
  );
  protected readonly columns = computed(() =>
    requireTableColumns(
      this.schemaApi.getPropertySchema(this.uiElement().controlId),
      this.schemaApi.getDataSchema(),
      readTableColumnOptions(this.uiElement().options, ColumnsOption),
      ReadOnlyTable.controlSelector,
    ),
  );
  protected readonly rows = computed((): readonly RowView[] => {
    const controlId = this.uiElement().controlId;
    if (!this.viewDataApi.hasProperty(controlId)) {
      return [];
    }

    const value = this.viewDataApi.getValue(controlId);
    if (!Array.isArray(value)) {
      return [];
    }

    const columns = this.columns();
    return value.filter(isPlainObject).map((row) => ({
      cells: columns.map((column, index) => ({
        value: formatDisplayValue(row[column.propertyId]),
        align: column.align,
        isRowHeader: index === 0,
      })),
    }));
  });

  protected override validateSchemaTypeCompatibility(controlId: string): void {
    super.validateSchemaTypeCompatibility(controlId);

    assertTableItemsSchema(
      this.schemaApi.getPropertySchema(controlId),
      this.schemaApi.getDataSchema(),
      controlId,
      ReadOnlyTable.controlSelector,
      readTableColumnOptions(this.uiElement().options, ColumnsOption).map(
        (column) => column.propertyId,
      ),
    );
  }
}
