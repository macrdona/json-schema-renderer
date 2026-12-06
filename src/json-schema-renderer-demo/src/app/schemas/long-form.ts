import {
  ElementType,
  JsonSchemaType,
  type ControlElement,
  type FormDefinition,
  type JsonSchema,
  type LayoutElement,
  type UiSchema,
} from '@macrdona/json-schema-renderer-core';
import {
  ValidationFormat,
  type DataSourceApi,
  type DataSourceOptions,
} from '@macrdona/json-schema-renderer-kit';
import {
  Checkbox,
  CheckboxGroup,
  ColumnLayout,
  Dropdown,
  EditableTable,
  Headings,
  Paragraph,
  RadioGroup,
  RowLayout,
  TextInput,
  TextInputType,
} from '../elements';
import { ComplexFormChoice } from './complex-form';
import { localized, localizedTableColumn } from './localized';
import { registerAsyncSources, translationKeyOptions } from './register-data-sources';

const SectionCount = 12;
const FieldsPerRow = 3;
const DefaultQuantity = 1;

const HeadingLevel = {
  Form: 2,
  Section: 3,
} as const;

const LongFormKind = {
  Text: 'text',
  Checkbox: 'checkbox',
  Radio: 'radio',
  CheckboxGroup: 'checkboxGroup',
  Dropdown: 'dropdown',
  Table: 'table',
} as const;

type LongFormKind = (typeof LongFormKind)[keyof typeof LongFormKind];

const FieldOrder = [
  LongFormKind.Text,
  LongFormKind.Checkbox,
  LongFormKind.Radio,
  LongFormKind.CheckboxGroup,
  LongFormKind.Dropdown,
  LongFormKind.Table,
] as const;

const LongFormInstanceId = {
  First: 'form1',
  Second: 'form2',
} as const;

const LongFormTitle = {
  First: 'Performance form 1',
  Second: 'Performance form 2',
} as const;

const LongFormDescription =
  'A long nested form that exercises every kit form control and validator, used to measure render time and memory.';

const TextConstraint = {
  Plain: 'plain',
  Email: 'email',
  Url: 'url',
  Phone: 'phone',
  UsPhone: 'usPhone',
  Const: 'const',
  Integer: 'integer',
  Decimal: 'decimal',
} as const;

type TextConstraint = (typeof TextConstraint)[keyof typeof TextConstraint];

const TextConstraints = [
  TextConstraint.Plain,
  TextConstraint.Email,
  TextConstraint.Url,
  TextConstraint.Phone,
  TextConstraint.UsPhone,
  TextConstraint.Const,
  TextConstraint.Integer,
  TextConstraint.Decimal,
] as const;

const TextLength = {
  Min: 1,
  Max: 40,
} as const;

const TextPattern = '^Value [0-9]+$';
const ConfirmationCode = 'CONFIRM';
const PhonePrefix = '+1415555';
const UsPhonePrefix = '415-555-';
const IntegerBound = {
  Minimum: 1,
  Maximum: 20,
} as const;
const DecimalBound = {
  ExclusiveMinimum: 0,
  ExclusiveMaximum: 100,
  MultipleOf: 5,
} as const;
const TopicItemBound = {
  Min: 1,
  Max: 3,
} as const;
const TableItemBound = {
  Min: 1,
  Max: 5,
} as const;
const QuantityBound = {
  Minimum: 1,
  Maximum: 100,
} as const;
const PriceBound = {
  ExclusiveMinimum: 0,
  ExclusiveMaximum: 1000,
  MultipleOf: 1,
} as const;
const ItemLength = {
  Min: 1,
  Max: 40,
} as const;

const TableColumnId = {
  Item: 'item',
  Quantity: 'quantity',
  Price: 'price',
} as const;

const TableRequiredColumns = [
  TableColumnId.Item,
  TableColumnId.Quantity,
  TableColumnId.Price,
] as const;

const SelectorByKind = {
  [LongFormKind.Text]: TextInput.controlSelector,
  [LongFormKind.Checkbox]: Checkbox.controlSelector,
  [LongFormKind.Radio]: RadioGroup.controlSelector,
  [LongFormKind.CheckboxGroup]: CheckboxGroup.controlSelector,
  [LongFormKind.Dropdown]: Dropdown.controlSelector,
  [LongFormKind.Table]: EditableTable.controlSelector,
} as const;

const KindLabel = {
  [LongFormKind.Text]: 'Text',
  [LongFormKind.Checkbox]: 'Subscribe',
  [LongFormKind.Radio]: 'Plan',
  [LongFormKind.CheckboxGroup]: 'Topics',
  [LongFormKind.Dropdown]: 'Country',
  [LongFormKind.Table]: 'Line items',
} as const;

const planValues = Object.values(ComplexFormChoice.Plan);
const topicValues = Object.values(ComplexFormChoice.Topic);
const countryValues = Object.values(ComplexFormChoice.Country);

const ChoiceOptionsByKind: Partial<Record<LongFormKind, DataSourceOptions>> = {
  [LongFormKind.Radio]: translationKeyOptions(planValues),
  [LongFormKind.CheckboxGroup]: translationKeyOptions(topicValues),
  [LongFormKind.Dropdown]: translationKeyOptions(countryValues),
};

type LongFormInstance = {
  id: string;
  definition: FormDefinition;
  emptyData: null;
  filledData: Record<string, unknown>;
  choiceSources: Record<string, DataSourceOptions>;
};

function fieldControlId(instanceId: string, sectionNumber: number, kind: LongFormKind): string {
  return `${instanceId}Section${sectionNumber}${kind}`;
}

function fieldLabel(title: string, sectionNumber: number, kind: LongFormKind): string {
  return `${title} section ${sectionNumber} ${KindLabel[kind]}`;
}

function textConstraint(sectionIndex: number): TextConstraint {
  return TextConstraints[sectionIndex % TextConstraints.length];
}

function textSchema(sectionIndex: number, title: string): JsonSchema {
  switch (textConstraint(sectionIndex)) {
    case TextConstraint.Plain:
      return {
        type: JsonSchemaType.String,
        title,
        minLength: TextLength.Min,
        maxLength: TextLength.Max,
        pattern: TextPattern,
      };
    case TextConstraint.Email:
      return {
        type: JsonSchemaType.String,
        title,
        format: ValidationFormat.Email,
        minLength: TextLength.Min,
        maxLength: TextLength.Max,
      };
    case TextConstraint.Url:
      return {
        type: JsonSchemaType.String,
        title,
        format: ValidationFormat.Url,
        minLength: TextLength.Min,
        maxLength: TextLength.Max,
      };
    case TextConstraint.Phone:
      return {
        type: JsonSchemaType.String,
        title,
        format: ValidationFormat.Phone,
        minLength: TextLength.Min,
        maxLength: TextLength.Max,
      };
    case TextConstraint.UsPhone:
      return {
        type: JsonSchemaType.String,
        title,
        format: ValidationFormat.UsPhone,
        minLength: TextLength.Min,
        maxLength: TextLength.Max,
      };
    case TextConstraint.Const:
      return {
        type: JsonSchemaType.String,
        title,
        const: ConfirmationCode,
        minLength: TextLength.Min,
        maxLength: TextLength.Max,
      };
    case TextConstraint.Integer:
      return {
        type: JsonSchemaType.Integer,
        title,
        minimum: IntegerBound.Minimum,
        maximum: IntegerBound.Maximum,
      };
    case TextConstraint.Decimal:
      return {
        type: JsonSchemaType.Number,
        title,
        exclusiveMinimum: DecimalBound.ExclusiveMinimum,
        exclusiveMaximum: DecimalBound.ExclusiveMaximum,
        multipleOf: DecimalBound.MultipleOf,
      };
  }
}

function textInputType(sectionIndex: number): TextInputType | undefined {
  switch (textConstraint(sectionIndex)) {
    case TextConstraint.Email:
      return TextInputType.Email;
    case TextConstraint.Url:
      return TextInputType.Url;
    case TextConstraint.Phone:
    case TextConstraint.UsPhone:
      return TextInputType.Tel;
    case TextConstraint.Integer:
    case TextConstraint.Decimal:
      return TextInputType.Number;
    case TextConstraint.Plain:
    case TextConstraint.Const:
      return undefined;
  }
}

function propertyFor(kind: LongFormKind, title: string, sectionIndex: number): JsonSchema {
  switch (kind) {
    case LongFormKind.Text:
      return textSchema(sectionIndex, title);
    case LongFormKind.Checkbox:
      return { type: JsonSchemaType.Boolean, title, const: true };
    case LongFormKind.Radio:
      return { type: JsonSchemaType.String, title, enum: [...planValues] };
    case LongFormKind.Dropdown:
      return { type: JsonSchemaType.String, title, enum: [...countryValues] };
    case LongFormKind.CheckboxGroup:
      return {
        type: JsonSchemaType.Array,
        title,
        minItems: TopicItemBound.Min,
        maxItems: TopicItemBound.Max,
        uniqueItems: true,
        items: { type: JsonSchemaType.String, enum: [...topicValues] },
      };
    case LongFormKind.Table:
      return {
        type: JsonSchemaType.Array,
        title,
        minItems: TableItemBound.Min,
        maxItems: TableItemBound.Max,
        items: {
          type: JsonSchemaType.Object,
          required: [...TableRequiredColumns],
          properties: {
            [TableColumnId.Item]: {
              type: JsonSchemaType.String,
              title: 'Item',
              minLength: ItemLength.Min,
              maxLength: ItemLength.Max,
            },
            [TableColumnId.Quantity]: {
              type: JsonSchemaType.Integer,
              title: 'Qty',
              minimum: QuantityBound.Minimum,
              maximum: QuantityBound.Maximum,
              default: DefaultQuantity,
            },
            [TableColumnId.Price]: {
              type: JsonSchemaType.Number,
              title: 'Price',
              exclusiveMinimum: PriceBound.ExclusiveMinimum,
              exclusiveMaximum: PriceBound.ExclusiveMaximum,
              multipleOf: PriceBound.MultipleOf,
            },
          },
        },
      };
  }
}

function filledValue(kind: LongFormKind, sectionIndex: number): unknown {
  const sectionNumber = sectionIndex + 1;

  switch (kind) {
    case LongFormKind.Text:
      return filledTextValue(sectionIndex);
    case LongFormKind.Checkbox:
      return true;
    case LongFormKind.Radio:
      return planValues[sectionIndex % planValues.length];
    case LongFormKind.CheckboxGroup:
      return [topicValues[sectionIndex % topicValues.length]];
    case LongFormKind.Dropdown:
      return countryValues[sectionIndex % countryValues.length];
    case LongFormKind.Table:
      return [
        {
          [TableColumnId.Item]: `Item ${sectionNumber}`,
          [TableColumnId.Quantity]: sectionNumber,
          [TableColumnId.Price]: sectionNumber,
        },
      ];
  }
}

function filledTextValue(sectionIndex: number): string | number {
  const sectionNumber = sectionIndex + 1;

  switch (textConstraint(sectionIndex)) {
    case TextConstraint.Plain:
      return `Value ${sectionNumber}`;
    case TextConstraint.Email:
      return `section${sectionNumber}@example.com`;
    case TextConstraint.Url:
      return `https://example.com/section-${sectionNumber}`;
    case TextConstraint.Phone:
      return `${PhonePrefix}${String(sectionNumber).padStart(4, '0')}`;
    case TextConstraint.UsPhone:
      return `${UsPhonePrefix}${1000 + sectionNumber}`;
    case TextConstraint.Const:
      return ConfirmationCode;
    case TextConstraint.Integer:
      return sectionNumber;
    case TextConstraint.Decimal:
      return sectionNumber * DecimalBound.MultipleOf;
  }
}

function controlElement(
  instanceId: string,
  sectionNumber: number,
  kind: LongFormKind,
  title: string,
): ControlElement {
  const controlId = fieldControlId(instanceId, sectionNumber, kind);
  const label = fieldLabel(title, sectionNumber, kind);

  if (kind === LongFormKind.Table) {
    return {
      elementType: ElementType.Control,
      controlId,
      controlSelector: SelectorByKind[kind],
      options: {
        caption: localized(label),
        addRowLabel: localized('Add row'),
        columns: [
          localizedTableColumn(TableColumnId.Item, 'Item'),
          localizedTableColumn(TableColumnId.Quantity, 'Qty'),
          localizedTableColumn(TableColumnId.Price, 'Price'),
        ],
      },
    };
  }

  const inputType = kind === LongFormKind.Text ? textInputType(sectionNumber - 1) : undefined;

  return {
    elementType: ElementType.Control,
    controlId,
    controlSelector: SelectorByKind[kind],
    options: {
      label: localized(label),
      ...(inputType === undefined ? {} : { type: inputType }),
    },
  };
}

function rowLayout(elements: UiSchema[]): LayoutElement {
  return {
    elementType: ElementType.Layout,
    layoutSelector: RowLayout.layoutSelector,
    elements,
  };
}

function createLongForm(instanceId: string, title: string): LongFormInstance {
  const properties: Record<string, JsonSchema> = {};
  const filledData: Record<string, unknown> = {};
  const choiceSources: Record<string, DataSourceOptions> = {};
  const sections: LayoutElement[] = [];

  for (let sectionIndex = 0; sectionIndex < SectionCount; sectionIndex++) {
    const sectionNumber = sectionIndex + 1;
    const inlineControls: ControlElement[] = [];
    let tableControl: ControlElement | undefined;

    for (const kind of FieldOrder) {
      const controlId = fieldControlId(instanceId, sectionNumber, kind);
      const label = fieldLabel(title, sectionNumber, kind);
      properties[controlId] = propertyFor(kind, label, sectionIndex);
      filledData[controlId] = filledValue(kind, sectionIndex);

      const options = ChoiceOptionsByKind[kind];
      if (options !== undefined) {
        choiceSources[controlId] = options;
      }

      const element = controlElement(instanceId, sectionNumber, kind, title);
      if (kind === LongFormKind.Table) {
        tableControl = element;
      } else {
        inlineControls.push(element);
      }
    }

    const rows: LayoutElement[] = [];
    for (let index = 0; index < inlineControls.length; index += FieldsPerRow) {
      rows.push(rowLayout(inlineControls.slice(index, index + FieldsPerRow)));
    }

    const sectionElements: UiSchema[] = [
      {
        elementType: ElementType.Content,
        contentSelector: Headings.contentSelector,
        options: {
          level: HeadingLevel.Section,
          text: localized(`${title} section ${sectionNumber}`),
        },
      },
      ...rows,
    ];
    if (tableControl !== undefined) {
      sectionElements.push(tableControl);
    }

    sections.push({
      elementType: ElementType.Layout,
      layoutSelector: ColumnLayout.layoutSelector,
      elements: sectionElements,
    });
  }

  return {
    id: instanceId,
    emptyData: null,
    filledData,
    choiceSources,
    definition: {
      formDataSchema: {
        type: JsonSchemaType.Object,
        title,
        properties,
        required: Object.keys(properties),
      },
      uiSchema: {
        elementType: ElementType.Layout,
        layoutSelector: ColumnLayout.layoutSelector,
        elements: [
          {
            elementType: ElementType.Content,
            contentSelector: Headings.contentSelector,
            options: { level: HeadingLevel.Form, text: localized(title) },
          },
          {
            elementType: ElementType.Content,
            contentSelector: Paragraph.contentSelector,
            options: { text: localized(LongFormDescription) },
          },
          ...sections,
        ],
      },
    },
  };
}

export const longFormInstances: readonly LongFormInstance[] = [
  createLongForm(LongFormInstanceId.First, LongFormTitle.First),
  createLongForm(LongFormInstanceId.Second, LongFormTitle.Second),
];

export function registerLongFormDataSources(dataSourceApi: DataSourceApi): void {
  const sources: Record<string, DataSourceOptions> = {};
  for (const instance of longFormInstances) {
    Object.assign(sources, instance.choiceSources);
  }

  registerAsyncSources(dataSourceApi, sources);
}
