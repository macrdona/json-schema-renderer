import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomViewControl,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
  type Translatable,
} from '@macrdona/json-schema-renderer-core';
import {
  CardFieldOptionSchema,
  FieldCardSpan,
  readCardFieldOptions,
  readEnum,
  readInteger,
  readOptionalString,
  requireCardFields,
  type CardField,
} from '../../shared';
import { isEmptyValue } from '../../validators/validator-utils';

export const FieldCardLayout = {
  Columns: 'columns',
  Rows: 'rows',
} as const;

export type FieldCardLayout = (typeof FieldCardLayout)[keyof typeof FieldCardLayout];

const LAYOUTS: readonly FieldCardLayout[] = Object.values(FieldCardLayout);

const FieldCardOption = {
  Title: 'title',
  Layout: 'layout',
  Columns: 'columns',
  ActionLabel: 'actionLabel',
  ActionHref: 'actionHref',
  Fields: 'fields',
} as const;

const EmptyValueLabel = 'Not provided';
const DefaultActionHref = '#';
const DefaultColumnCount = 3;
const PropertyPathSeparator = '.';
const MIN_FIELDS = 1;
const SpanClass = {
  [FieldCardSpan.Two]: 'field-span-2',
  [FieldCardSpan.All]: 'field-span-all',
} as const;

type FieldCardFieldView = {
  propertyId: string;
  label: Translatable;
  value: string;
  empty: boolean;
  monospace: boolean;
  multiline: boolean;
  span: FieldCardSpan | null;
};

@Component({
  selector: 'jsr-read-only-card',
  imports: [TranslatePipe],
  templateUrl: './read-only-card.html',
  styleUrl: './read-only-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReadOnlyCard extends AbstractCustomViewControl {
  static readonly controlSelector = 'read-only-card';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    required: [FieldCardOption.Fields],
    properties: {
      title: { type: JsonSchemaType.String },
      layout: { type: JsonSchemaType.String, enum: [...LAYOUTS] },
      columns: { type: JsonSchemaType.Integer, minimum: 1, maximum: 4 },
      actionLabel: { type: JsonSchemaType.String },
      actionHref: { type: JsonSchemaType.String },
      fields: {
        type: JsonSchemaType.Array,
        minItems: MIN_FIELDS,
        items: CardFieldOptionSchema,
      },
    },
  };

  protected readonly title = computed(() =>
    readOptionalString(this.uiElement().options, FieldCardOption.Title),
  );
  protected readonly layout = computed(() =>
    readEnum(this.uiElement().options, FieldCardOption.Layout, LAYOUTS, FieldCardLayout.Columns),
  );
  protected readonly columnCount = computed(() =>
    readInteger(this.uiElement().options, FieldCardOption.Columns, DefaultColumnCount),
  );
  protected readonly actionLabel = computed(() =>
    readOptionalString(this.uiElement().options, FieldCardOption.ActionLabel),
  );
  protected readonly actionHref = computed(
    () =>
      readOptionalString(this.uiElement().options, FieldCardOption.ActionHref) ?? DefaultActionHref,
  );
  protected readonly cardFields = computed(() =>
    requireCardFields(
      this.schemaApi.getPropertySchema(this.uiElement().controlId),
      this.schemaApi.getDataSchema(),
      readCardFieldOptions(this.uiElement().options, FieldCardOption.Fields),
      ReadOnlyCard.controlSelector,
    ),
  );
  protected readonly fields = computed((): readonly FieldCardFieldView[] =>
    this.cardFields().map((field) => this.toFieldView(field)),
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

  protected spanClass(field: FieldCardFieldView): string {
    if (field.span === null) {
      return '';
    }

    return SpanClass[field.span];
  }

  protected valueLines(value: string): readonly string[] {
    return value.split('\n');
  }

  private toFieldView(field: CardField): FieldCardFieldView {
    const rawValue = this.resolveFieldValue(field.propertyId);
    const empty = isEmptyValue(rawValue);
    return {
      propertyId: field.propertyId,
      label: field.label,
      value: empty ? EmptyValueLabel : String(rawValue),
      empty,
      monospace: field.monospace,
      multiline: field.multiline,
      span: field.span,
    };
  }

  private resolveFieldValue(propertyId: string): unknown {
    const controlId = this.uiElement().controlId;
    const nestedPath = `${controlId}${PropertyPathSeparator}${propertyId}`;
    if (this.viewDataApi.hasProperty(nestedPath)) {
      return this.viewDataApi.getValue(nestedPath);
    }

    if (!this.viewDataApi.hasProperty(controlId)) {
      return undefined;
    }

    const objectValue = this.viewDataApi.getValue(controlId);
    if (typeof objectValue !== 'object' || objectValue === null || Array.isArray(objectValue)) {
      return undefined;
    }

    return (objectValue as Record<string, unknown>)[propertyId];
  }
}
