import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomViewControl,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import {
  readOptionalTranslatable,
  readTableColumnOptions,
  requireTableColumns,
  TableColumnOptionSchema,
  TranslatableOptionSchema,
  type TableColumn,
} from '../../shared';
import { primaryType } from '../../validators/validator-utils';

const EmptyString = '';
const CaptionOption = 'caption';
const ColumnsOption = 'columns';
const MIN_COLUMNS = 1;

@Component({
  selector: 'jsr-read-only-table',
  imports: [TranslatePipe],
  templateUrl: './read-only-table.html',
  styleUrl: './read-only-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReadOnlyTable extends AbstractCustomViewControl {
  static readonly controlSelector = 'read-only-table';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    required: [ColumnsOption],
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
        },
      },
    ],
  };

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
  protected readonly rows = computed((): readonly Record<string, unknown>[] => {
    const controlId = this.uiElement().controlId;
    if (!this.viewDataApi.hasProperty(controlId)) {
      return [];
    }

    const value = this.viewDataApi.getValue(controlId);
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter(
      (entry): entry is Record<string, unknown> =>
        typeof entry === 'object' && entry !== null && !Array.isArray(entry),
    );
  });

  protected isNumericColumn(column: TableColumn): boolean {
    const type = primaryType(column.schema);
    return type === JsonSchemaType.Integer || type === JsonSchemaType.Number;
  }

  protected cellValue(row: Record<string, unknown>, propertyId: string): string {
    const value = row[propertyId];
    return value === null || value === undefined ? EmptyString : String(value);
  }
}
