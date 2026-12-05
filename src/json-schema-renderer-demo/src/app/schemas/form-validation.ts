import { ElementType, FormDefinition, JsonSchemaType } from '@macrdona/json-schema-renderer-core';
import { DataSourceApi, ValidationFormat } from '@macrdona/json-schema-renderer-kit';
import { TextInputType } from '../elements';
import { localized, localizedTableColumn } from './localized';
import { registerAsyncSources, translationKeyOptions } from './register-data-sources';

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
        options: { level: 2, text: localized('Kit validators') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: localized(
            'Exercises required, type, string, number, format, enum, const, array, and editable table columns (string, integer, number, select, boolean).',
          ),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'username',
        controlSelector: 'text-input',
        options: {
          label: localized('Username'),
          helpText: localized('Required. 3-12 lowercase letters, numbers, or underscores.'),
          placeholder: localized('ada_lovelace'),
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
              label: localized('Age'),
              helpText: localized('Integer from 18 to 65.'),
              type: TextInputType.Number,
            },
          },
          {
            elementType: ElementType.Control,
            controlId: 'score',
            controlSelector: 'text-input',
            options: {
              label: localized('Score'),
              helpText: localized('Multiple of 5 between 0 and 100 (exclusive).'),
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
          label: localized('Email'),
          type: TextInputType.Email,
          placeholder: localized('ada@example.com'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'website',
        controlSelector: 'text-input',
        options: {
          label: localized('Website'),
          type: TextInputType.Url,
          placeholder: localized('https://example.com'),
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
              label: localized('International phone'),
              type: TextInputType.Tel,
              placeholder: localized('+14155552671'),
            },
          },
          {
            elementType: ElementType.Control,
            controlId: 'usPhone',
            controlSelector: 'text-input',
            options: {
              label: localized('US phone'),
              type: TextInputType.Tel,
              placeholder: localized('415-555-2671'),
            },
          },
        ],
      },
      {
        elementType: ElementType.Control,
        controlId: 'plan',
        controlSelector: 'dropdown',
        options: {
          label: localized('Plan'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'confirmationCode',
        controlSelector: 'text-input',
        options: {
          label: localized('Confirmation code'),
          helpText: localized('Must equal CONFIRM.'),
          placeholder: localized('CONFIRM'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'acceptTerms',
        controlSelector: 'checkbox',
        options: { label: localized('I accept the terms') },
      },
      {
        elementType: ElementType.Control,
        controlId: 'topics',
        controlSelector: 'checkbox-group',
        options: {
          label: localized('Topics'),
          helpText: localized('Select exactly two unique topics.'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'items',
        controlSelector: 'editable-table',
        options: {
          caption: localized(
            'Editable table columns: string, integer, decimal number, select, and boolean.',
          ),
          addRowLabel: localized('Add row'),
          columns: [
            localizedTableColumn('item', 'Item'),
            localizedTableColumn('quantity', 'Qty'),
            localizedTableColumn('price', 'Price'),
            {
              propertyId: 'supplier',
              label: localized('Supplier'),
              choices: [
                { value: ValidationSupplier.Acme, label: localized('Acme') },
                { value: ValidationSupplier.Globex, label: localized('Globex') },
                { value: ValidationSupplier.Initech, label: localized('Initech') },
              ],
            },
            localizedTableColumn('taxable', 'Taxable'),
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

export const invalidValidationFormData: Record<string, unknown> = {
  username: 'AB',
  age: 10,
  score: 0,
  email: 'not-an-email',
  website: 'example.com',
  phone: '4155552671',
  usPhone: '555-2671',
  plan: ValidationPlan.Growth,
  confirmationCode: 'NOPE',
  acceptTerms: false,
  topics: [ValidationTopic.Product],
  items: [
    {
      item: '',
      quantity: 0,
      price: 0,
      supplier: ValidationSupplier.Acme,
      taxable: false,
    },
  ],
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
