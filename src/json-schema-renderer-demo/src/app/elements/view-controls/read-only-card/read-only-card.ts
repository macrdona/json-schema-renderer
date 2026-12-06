import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
  type Translatable,
} from '@macrdona/json-schema-renderer-core';
import {
  AbstractKitViewControl,
  TranslatableOptionSchema,
  readEnum,
  readInteger,
  readOptionalString,
  readOptionalTranslatable,
} from '@macrdona/json-schema-renderer-kit';
import { isEmptyValue } from '../../shared/schema-values';
import {
  CardFieldOptionSchema,
  FieldCardSpan,
  assertCardFieldsSchema,
  readCardFieldOptions,
  requireCardFields,
  type CardField,
} from '../../shared';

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
const MinColumnCount = 1;
const MaxColumnCount = 4;
const TabletMaxColumns = 2;
const PropertyPathSeparator = '.';
const MIN_FIELDS = 1;
const FieldSpanClassPrefix = 'field-span-';
const SpanClass = {
  [FieldCardSpan.Two]: `${FieldSpanClassPrefix}${FieldCardSpan.Two}`,
  [FieldCardSpan.All]: `${FieldSpanClassPrefix}${FieldCardSpan.All}`,
} as const;
const LayoutClass = {
  [FieldCardLayout.Columns]: 'field-grid',
  [FieldCardLayout.Rows]: 'field-rows',
} as const;

type FieldCardFieldView = {
  propertyId: string;
  label: Translatable;
  value: string;
  empty: boolean;
  monospace: boolean;
  multiline: boolean;
  spanClass: string;
};

/**
 * View control that displays the properties of an object as labeled fields in a card. Empty values are displayed as "Not provided".
 *
 * Selector: `read-only-card`
 * Compatible schema types: object
 *
 * Options:
 * - `fields` (required): the fields of the card, each with a `propertyId`, a translatable `label`, and optional `monospace`, `multiline`,
 *   and `span` settings
 * - `title`: the translatable title of the card
 * - `layout`: one of columns or rows. Defaults to columns.
 * - `columns`: the number of columns of the columns layout, from 1 to 4. Defaults to 3.
 * - `actionLabel`: the translatable label of the action link displayed in the card header
 * - `actionHref`: the URL of the action link. Defaults to "#".
 *
 * A {@link JsonSchemaRendererDemoError} is thrown when a field does not match a property of the object schema.
 *
 * Properties:
 * - `controlSelector` (public, static): the selector used in the UI schema, `read-only-card`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `compatibleSchemaTypes` (protected): the schema types the control's property can have: object
 * - `title` (protected): a signal of the `title` option
 * - `layout` (protected): a signal of the `layout` option
 * - `columnCount` (protected): a signal of the `columns` option
 * - `mediumColumnCount` (protected): a signal of the number of columns on medium screens (at most 2)
 * - `actionLabel` (protected): a signal of the `actionLabel` option
 * - `actionHref` (protected): a signal of the `actionHref` option
 * - `hasHeader` (protected): a signal of whether the card has a title or an action
 * - `layoutClass` (protected): a signal of the class for the layout
 * - `useColumns` (protected): a signal of whether the columns layout is used
 * - `cardFields` (protected): a signal of the resolved fields
 * - `fields` (protected): a signal of the fields to render, with their display values
 *
 * Methods:
 * - `validateSchemaTypeCompatibility(controlId)` (protected): also checks the fields against the object schema
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractKitViewControl}
 */
@Component({
  selector: 'jsr-read-only-card',
  imports: [TranslatePipe],
  templateUrl: './read-only-card.html',
  styleUrl: './read-only-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[hidden]': 'isHidden()',
  },
})
export class ReadOnlyCard extends AbstractKitViewControl {
  static readonly controlSelector = 'read-only-card';

  protected override readonly compatibleSchemaTypes = [JsonSchemaType.Object];

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    required: [FieldCardOption.Fields],
    properties: {
      title: TranslatableOptionSchema,
      layout: { type: JsonSchemaType.String, enum: [...LAYOUTS] },
      columns: { type: JsonSchemaType.Integer, minimum: MinColumnCount, maximum: MaxColumnCount },
      actionLabel: TranslatableOptionSchema,
      actionHref: { type: JsonSchemaType.String },
      fields: {
        type: JsonSchemaType.Array,
        minItems: MIN_FIELDS,
        items: CardFieldOptionSchema,
      },
    },
  };

  protected readonly title = computed(() =>
    readOptionalTranslatable(this.uiElement().options, FieldCardOption.Title),
  );
  protected readonly layout = computed(() =>
    readEnum(this.uiElement().options, FieldCardOption.Layout, LAYOUTS, FieldCardLayout.Columns),
  );
  protected readonly columnCount = computed(() => {
    const value = readInteger(
      this.uiElement().options,
      FieldCardOption.Columns,
      DefaultColumnCount,
    );
    return value >= MinColumnCount && value <= MaxColumnCount ? value : DefaultColumnCount;
  });
  protected readonly mediumColumnCount = computed(() =>
    Math.min(TabletMaxColumns, this.columnCount()),
  );
  protected readonly actionLabel = computed(() =>
    readOptionalTranslatable(this.uiElement().options, FieldCardOption.ActionLabel),
  );
  protected readonly actionHref = computed(
    () =>
      readOptionalString(this.uiElement().options, FieldCardOption.ActionHref) ?? DefaultActionHref,
  );
  protected readonly hasHeader = computed(
    () => this.title() !== undefined || this.actionLabel() !== undefined,
  );
  protected readonly layoutClass = computed(() => LayoutClass[this.layout()]);
  protected readonly useColumns = computed(() => this.layout() === FieldCardLayout.Columns);
  protected readonly cardFields = computed(() =>
    requireCardFields(
      this.schemaApi.getPropertySchema(this.uiElement().controlId),
      readCardFieldOptions(this.uiElement().options, FieldCardOption.Fields),
      ReadOnlyCard.controlSelector,
    ),
  );
  protected readonly fields = computed((): readonly FieldCardFieldView[] => {
    const useColumns = this.useColumns();
    return this.cardFields().map((field) => this.#toFieldView(field, useColumns));
  });

  protected override validateSchemaTypeCompatibility(controlId: string): void {
    super.validateSchemaTypeCompatibility(controlId);

    assertCardFieldsSchema(
      this.schemaApi.getPropertySchema(controlId),
      ReadOnlyCard.controlSelector,
      readCardFieldOptions(this.uiElement().options, FieldCardOption.Fields).map(
        (field) => field.propertyId,
      ),
    );
  }

  #toFieldView(field: CardField, useColumns: boolean): FieldCardFieldView {
    const rawValue = this.#resolveFieldValue(field.propertyId);
    const empty = isEmptyValue(rawValue);
    return {
      propertyId: field.propertyId,
      label: field.label,
      value: empty ? EmptyValueLabel : String(rawValue),
      empty,
      monospace: field.monospace,
      multiline: field.multiline,
      spanClass: useColumns && field.span !== null ? SpanClass[field.span] : '',
    };
  }

  #resolveFieldValue(propertyId: string): unknown {
    const path = `${this.uiElement().controlId}${PropertyPathSeparator}${propertyId}`;
    return this.viewDataApi.hasProperty(path) ? this.viewDataApi.getValue(path) : undefined;
  }
}
