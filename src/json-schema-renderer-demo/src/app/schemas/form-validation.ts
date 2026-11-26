import {
  ElementType,
  FormDefinition,
  JsonSchemaType,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { DataSourceApi, TextInputType, ValidationFormat } from '@macrdona/json-schema-renderer-kit';
import { registerAsyncSources, translationKeyOptions } from './register-data-sources';

const translationKey = (translation: string) => ({
  type: TranslatableType.TranslationKey,
  translation,
});

const tableColumn = (propertyId: string, label: string) => ({
  propertyId,
  label: translationKey(label),
});

export const ValidationPlan = {
  Starter: 'starter',
  Growth: 'growth',
  Enterprise: 'enterprise',
} as const;

export type ValidationPlan = (typeof ValidationPlan)[keyof typeof ValidationPlan];

export const ValidationTopic = {
  Product: 'product',
  Billing: 'billing',
  Security: 'security',
} as const;

export type ValidationTopic = (typeof ValidationTopic)[keyof typeof ValidationTopic];

export const ValidationConstCode = {
  Confirm: 'CONFIRM',
} as const;

export const ValidationSupplier = {
  Acme: 'acme',
  Globex: 'globex',
  Initech: 'initech',
} as const;

export type ValidationSupplier = (typeof ValidationSupplier)[keyof typeof ValidationSupplier];

export const formValidationDefinition: FormDefinition = {
  formDataSchema: {
    type: JsonSchemaType.Object,
    title: 'Form validation',
    properties: {
      username: {
        type: JsonSchemaType.String,
        title: 'Username',
        minLength: 3,
        maxLength: 12,
        pattern: '^[a-z0-9_]+$',
      },
      age: {
        type: JsonSchemaType.Integer,
        title: 'Age',
        minimum: 18,
        maximum: 65,
      },
      score: {
        type: JsonSchemaType.Number,
        title: 'Score',
        exclusiveMinimum: 0,
        exclusiveMaximum: 100,
        multipleOf: 5,
      },
      email: {
        type: JsonSchemaType.String,
        title: 'Email',
        format: ValidationFormat.Email,
      },
      website: {
        type: JsonSchemaType.String,
        title: 'Website',
        format: ValidationFormat.Url,
      },
      phone: {
        type: JsonSchemaType.String,
        title: 'International phone',
        format: ValidationFormat.Phone,
      },
      usPhone: {
        type: JsonSchemaType.String,
        title: 'US phone',
        format: ValidationFormat.UsPhone,
      },
      plan: {
        type: JsonSchemaType.String,
        title: 'Plan',
        enum: [ValidationPlan.Starter, ValidationPlan.Growth, ValidationPlan.Enterprise],
      },
      confirmationCode: {
        type: JsonSchemaType.String,
        title: 'Confirmation code',
        const: ValidationConstCode.Confirm,
      },
      acceptTerms: {
        type: JsonSchemaType.Boolean,
        title: 'Accept terms',
        const: true,
      },
      topics: {
        type: JsonSchemaType.Array,
        title: 'Topics',
        items: {
          type: JsonSchemaType.String,
          enum: [ValidationTopic.Product, ValidationTopic.Billing, ValidationTopic.Security],
        },
        minItems: 2,
        maxItems: 2,
        uniqueItems: true,
      },
      items: {
        type: JsonSchemaType.Array,
        title: 'Line items',
        items: {
          type: JsonSchemaType.Object,
          properties: {
            item: { type: JsonSchemaType.String, title: 'Item', minLength: 1 },
            quantity: {
              type: JsonSchemaType.Integer,
              title: 'Qty',
              minimum: 1,
              default: 1,
            },
            price: {
              type: JsonSchemaType.Number,
              title: 'Price',
              exclusiveMinimum: 0,
              multipleOf: 0.5,
            },
            supplier: {
              type: JsonSchemaType.String,
              title: 'Supplier',
              enum: [
                ValidationSupplier.Acme,
                ValidationSupplier.Globex,
                ValidationSupplier.Initech,
              ],
            },
            taxable: {
              type: JsonSchemaType.Boolean,
              title: 'Taxable',
              default: false,
            },
          },
          required: ['item', 'quantity', 'price', 'supplier', 'taxable'],
        },
        minItems: 1,
      },
    },
    required: [
      'username',
      'age',
      'score',
      'email',
      'website',
      'phone',
      'usPhone',
      'plan',
      'confirmationCode',
      'acceptTerms',
      'topics',
      'items',
    ],
  },
  uiSchema: {
    elementType: ElementType.Layout,
    layoutSelector: 'column-layout',
    elements: [
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: { level: 2, text: translationKey('Kit validators') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: translationKey(
            'Exercises required, type, string, number, format, enum, const, array, and editable table columns (string, integer, number, select, boolean).',
          ),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'username',
        controlSelector: 'text-input',
        options: {
          label: translationKey('Username'),
          helpText: translationKey('Required. 3-12 lowercase letters, numbers, or underscores.'),
          placeholder: translationKey('ada_lovelace'),
        },
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'row-layout',
        elements: [
          {
            elementType: ElementType.Control,
            controlId: 'age',
            controlSelector: 'text-input',
            options: {
              label: translationKey('Age'),
              helpText: translationKey('Integer from 18 to 65.'),
              type: TextInputType.Number,
            },
          },
          {
            elementType: ElementType.Control,
            controlId: 'score',
            controlSelector: 'text-input',
            options: {
              label: translationKey('Score'),
              helpText: translationKey('Multiple of 5 between 0 and 100 (exclusive).'),
              type: TextInputType.Number,
            },
          },
        ],
      },
      {
        elementType: ElementType.Control,
        controlId: 'email',
        controlSelector: 'text-input',
        options: {
          label: translationKey('Email'),
          type: TextInputType.Email,
          placeholder: translationKey('ada@example.com'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'website',
        controlSelector: 'text-input',
        options: {
          label: translationKey('Website'),
          type: TextInputType.Url,
          placeholder: translationKey('https://example.com'),
        },
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'row-layout',
        elements: [
          {
            elementType: ElementType.Control,
            controlId: 'phone',
            controlSelector: 'text-input',
            options: {
              label: translationKey('International phone'),
              type: TextInputType.Tel,
              placeholder: translationKey('+14155552671'),
            },
          },
          {
            elementType: ElementType.Control,
            controlId: 'usPhone',
            controlSelector: 'text-input',
            options: {
              label: translationKey('US phone'),
              type: TextInputType.Tel,
              placeholder: translationKey('415-555-2671'),
            },
          },
        ],
      },
      {
        elementType: ElementType.Control,
        controlId: 'plan',
        controlSelector: 'dropdown',
        options: {
          label: translationKey('Plan'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'confirmationCode',
        controlSelector: 'text-input',
        options: {
          label: translationKey('Confirmation code'),
          helpText: translationKey('Must equal CONFIRM.'),
          placeholder: translationKey('CONFIRM'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'acceptTerms',
        controlSelector: 'checkbox',
        options: { label: translationKey('I accept the terms') },
      },
      {
        elementType: ElementType.Control,
        controlId: 'topics',
        controlSelector: 'checkbox-group',
        options: {
          label: translationKey('Topics'),
          helpText: translationKey('Select exactly two unique topics.'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'items',
        controlSelector: 'editable-table',
        options: {
          caption: translationKey(
            'Editable table columns: string, integer, decimal number, select, and boolean.',
          ),
          columns: [
            tableColumn('item', 'Item'),
            tableColumn('quantity', 'Qty'),
            tableColumn('price', 'Price'),
            {
              propertyId: 'supplier',
              label: translationKey('Supplier'),
              choices: [
                { value: ValidationSupplier.Acme, label: translationKey('Acme') },
                { value: ValidationSupplier.Globex, label: translationKey('Globex') },
                { value: ValidationSupplier.Initech, label: translationKey('Initech') },
              ],
            },
            tableColumn('taxable', 'Taxable'),
          ],
        },
      },
    ],
  },
};

export function registerFormValidationDataSources(dataSourceApi: DataSourceApi): void {
  registerAsyncSources(dataSourceApi, {
    plan: translationKeyOptions(Object.values(ValidationPlan)),
    topics: translationKeyOptions(Object.values(ValidationTopic)),
  });
}

export const emptyValidationFormData: Record<string, unknown> = {
  acceptTerms: false,
  topics: [],
  items: [],
};

export const validValidationFormData: Record<string, unknown> = {
  username: 'ada_lovelace',
  age: 36,
  score: 95,
  email: 'ada@example.com',
  website: 'https://example.com',
  phone: '+14155552671',
  usPhone: '415-555-2671',
  plan: ValidationPlan.Growth,
  confirmationCode: ValidationConstCode.Confirm,
  acceptTerms: true,
  topics: [ValidationTopic.Product, ValidationTopic.Security],
  items: [
    {
      item: 'Notebook',
      quantity: 2,
      price: 12.5,
      supplier: ValidationSupplier.Acme,
      taxable: true,
    },
    {
      item: 'Pencil',
      quantity: 5,
      price: 1.5,
      supplier: ValidationSupplier.Globex,
      taxable: false,
    },
  ],
};
