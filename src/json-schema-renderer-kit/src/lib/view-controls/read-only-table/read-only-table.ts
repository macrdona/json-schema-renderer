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

/**
 * View control that displays an array of objects as a table. Each row is an item of the array, and the first column is used as the row header.
 *
 * Selector: `read-only-table`
 * Compatible schema types: array with object items of primitive properties
 *
 * Options:
 * - `columns` (required): the columns of the table, each with a `propertyId`, a translatable `label`, and optional `choices`
 * - `caption`: the translatable caption of the table
 *
 * A {@link JsonSchemaRendererKitError} is thrown when the items schema or a column definition is not supported.
 *
 * Properties:
 * - `controlSelector` (public, static): the selector used in the UI schema, `read-only-table`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `compatibleSchemaTypes` (protected): the schema types the control's property can have: array
 * - `TableColumnAlign` (protected): constants used by the template
 * - `caption` (protected): a signal of the `caption` option
 * - `columns` (protected): a signal of the resolved columns
 * - `rows` (protected): a signal of the rows to render, with the display value of each cell
 *
 * Methods:
 * - `validateSchemaTypeCompatibility(controlId)` (protected): also checks the items schema and the columns
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractKitViewControl}
 */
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
