import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomViewControl,
  JsonSchema,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import { readEnum, readInteger, readOptionalString } from '../../shared';

export const FieldCardLayout = {
  Columns: 'columns',
  Rows: 'rows',
} as const;

export type FieldCardLayout = (typeof FieldCardLayout)[keyof typeof FieldCardLayout];

const LAYOUTS: readonly FieldCardLayout[] = Object.values(FieldCardLayout);

interface FieldCardField {
  readonly label: string;
  readonly value: string;
  readonly empty?: boolean;
  readonly monospace?: boolean;
  readonly multiline?: boolean;
  readonly span?: '2' | 'all';
}

@Component({
  selector: 'jsr-read-only-card',
  templateUrl: './read-only-card.html',
  styleUrl: './read-only-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReadOnlyCard extends AbstractCustomViewControl {
  static readonly controlSelector = 'read-only-card';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      title: { type: JsonSchemaType.String },
      layout: { type: JsonSchemaType.String, enum: [...LAYOUTS] },
      columns: { type: JsonSchemaType.Integer, minimum: 1, maximum: 4 },
      actionLabel: { type: JsonSchemaType.String },
      actionHref: { type: JsonSchemaType.String },
    },
  };

  protected readonly fields: readonly FieldCardField[] = [
    { label: 'Account ID', value: 'ACC-20418', monospace: true },
    { label: 'Owner', value: 'Priya Raman' },
    { label: 'Phone', value: 'Not provided', empty: true },
    {
      label: 'Billing address',
      value: 'Harbor Street Cafe\n214 Water Street',
      multiline: true,
      span: 'all',
    },
  ];

  protected readonly title = computed(
    () => readOptionalString(this.uiElement().options, 'title') ?? 'Account details',
  );
  protected readonly layout = computed(() =>
    readEnum(this.uiElement().options, 'layout', LAYOUTS, FieldCardLayout.Columns),
  );
  protected readonly columnCount = computed(() =>
    readInteger(this.uiElement().options, 'columns', 3),
  );
  protected readonly actionLabel = computed(() =>
    readOptionalString(this.uiElement().options, 'actionLabel'),
  );
  protected readonly actionHref = computed(
    () => readOptionalString(this.uiElement().options, 'actionHref') ?? '#',
  );
  protected readonly gridClass = computed(() => {
    const columns = this.columnCount();
    if (columns === 1) {
      return 'field-grid field-cols-1';
    }
    if (columns === 3) {
      return 'field-grid field-cols-3';
    }
    if (columns === 4) {
      return 'field-grid field-cols-4';
    }
    return 'field-grid';
  });
  protected readonly useColumns = computed(() => this.layout() === FieldCardLayout.Columns);
  protected readonly useRows = computed(() => this.layout() === FieldCardLayout.Rows);

  protected spanClass(field: FieldCardField): string {
    if (field.span === 'all') {
      return 'field-span-all';
    }
    if (field.span === '2') {
      return 'field-span-2';
    }
    return '';
  }

  protected valueLines(value: string): readonly string[] {
    return value.split('\n');
  }
}
