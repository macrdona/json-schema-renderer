import {
  ElementType,
  FormDefinition,
  JsonSchemaType,
  UiSchema,
} from '@macrdona/json-schema-renderer-core';
import { DataSourceApi } from '@macrdona/json-schema-renderer-kit';
import { localized, localizedTableColumn } from './localized';
import { registerAsyncSources, translationKeyOptions } from './register-data-sources';

const PlanChoice = {
  Starter: 'Starter',
  Growth: 'Growth',
  Enterprise: 'Enterprise',
} as const;

const TopicChoice = {
  Product: 'Product updates',
  Billing: 'Billing',
  Security: 'Security',
} as const;

const CountryChoice = {
  UnitedStates: 'United States',
  Canada: 'Canada',
  UnitedKingdom: 'United Kingdom',
} as const;

export const ComplexFormChoice = {
  Plan: PlanChoice,
  Topic: TopicChoice,
  Country: CountryChoice,
} as const;

export const complexFormDefinition: FormDefinition = {
  formDataSchema: {
    type: JsonSchemaType.Object,
    title: 'Account intake',
    properties: {
      firstName: { type: JsonSchemaType.String, title: 'First name' },
      lastName: { type: JsonSchemaType.String, title: 'Last name' },
      email: { type: JsonSchemaType.String, title: 'Email address' },
      organization: { type: JsonSchemaType.String, title: 'Organization' },
      jobTitle: { type: JsonSchemaType.String, title: 'Job title' },
      plan: { type: JsonSchemaType.String, title: 'Plan' },
      topics: { type: JsonSchemaType.Array, items: { type: JsonSchemaType.String } },
      country: { type: JsonSchemaType.String, title: 'Country' },
      subscribe: { type: JsonSchemaType.Boolean, title: 'Subscribe' },
      items: {
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            item: { type: JsonSchemaType.String, title: 'Item' },
            quantity: { type: JsonSchemaType.Integer, title: 'Qty', default: 1 },
          },
        },
      },
    },
    required: ['firstName', 'email'],
  },
  uiSchema: {
    elementType: ElementType.Layout,
    layoutSelector: 'column-layout',
    elements: [
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: { level: 2, text: localized('Account intake') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: localized('A nested layout that exercises every kit edit control.'),
        },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'banner',
        options: {
          variant: 'info',
          title: localized('Demo form'),
          message: localized('Use this page to inspect empty or filled values.'),
        },
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Content,
            contentSelector: 'headings',
            options: { level: 3, text: localized('Personal details') },
          },
          {
            elementType: ElementType.Layout,
            layoutSelector: 'row-layout',
            elements: [
              {
                elementType: ElementType.Control,
                controlId: 'firstName',
                controlSelector: 'text-input',
                options: { label: localized('First name') },
              },
              {
                elementType: ElementType.Control,
                controlId: 'lastName',
                controlSelector: 'text-input',
                options: { label: localized('Last name') },
              },
            ],
          },
          {
            elementType: ElementType.Layout,
            layoutSelector: 'row-layout',
            elements: [
              {
                elementType: ElementType.Control,
                controlId: 'email',
                controlSelector: 'text-input',
                options: {
                  label: localized('Email address'),
                  helpText: localized('We only use it to send receipts.'),
                },
              },
              {
                elementType: ElementType.Control,
                controlId: 'organization',
                controlSelector: 'text-input',
                options: { label: localized('Organization') },
              },
            ],
          },
          {
            elementType: ElementType.Control,
            controlId: 'jobTitle',
            controlSelector: 'text-input',
            options: {
              label: localized('Job title'),
              placeholder: localized('Optional role'),
            },
          },
        ],
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Content,
            contentSelector: 'headings',
            options: { level: 3, text: localized('Preferences') },
          },
          {
            elementType: ElementType.Layout,
            layoutSelector: 'row-layout',
            elements: [
              {
                elementType: ElementType.Control,
                controlId: 'plan',
                controlSelector: 'radio-group',
                options: {
                  label: localized('Plan'),
                },
              },
              {
                elementType: ElementType.Control,
                controlId: 'topics',
                controlSelector: 'checkbox-group',
                options: {
                  label: localized('Notify me about'),
                },
              },
            ],
          },
          {
            elementType: ElementType.Layout,
            layoutSelector: 'row-layout',
            elements: [
              {
                elementType: ElementType.Control,
                controlId: 'country',
                controlSelector: 'dropdown',
                options: {
                  label: localized('Country'),
                },
              },
              {
                elementType: ElementType.Control,
                controlId: 'subscribe',
                controlSelector: 'checkbox',
                options: { label: localized('Email me product updates') },
              },
            ],
          },
        ],
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Content,
            contentSelector: 'headings',
            options: { level: 3, text: localized('Line items') },
          },
          {
            elementType: ElementType.Control,
            controlId: 'items',
            controlSelector: 'editable-table',
            options: {
              caption: localized('Add products or services for this account.'),
              addRowLabel: localized('Add row'),
              columns: [
                localizedTableColumn('item', 'Item'),
                localizedTableColumn('quantity', 'Qty'),
              ],
            },
          },
        ],
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: { level: 3, text: localized('Before you submit') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'bullet-list',
        options: {
          items: [
            localized('Review your details'),
            localized('Confirm the plan'),
            localized('Add at least one line item'),
          ],
        },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'status-icon',
        options: {
          kind: 'success',
          message: localized('Draft changes stay on this page only.'),
        },
      },
    ] satisfies UiSchema[],
  },
};

export function registerComplexFormDataSources(dataSourceApi: DataSourceApi): void {
  registerAsyncSources(dataSourceApi, {
    plan: translationKeyOptions(Object.values(PlanChoice)),
    topics: translationKeyOptions(Object.values(TopicChoice)),
    country: translationKeyOptions(Object.values(CountryChoice)),
  });
}

export const emptyComplexFormData: Record<string, unknown> | null = null;

export const filledComplexFormData: Record<string, unknown> = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  organization: 'Analytical Engines',
  jobTitle: 'Mathematician',
  plan: PlanChoice.Growth,
  topics: [TopicChoice.Product, TopicChoice.Security],
  country: CountryChoice.UnitedKingdom,
  subscribe: true,
  items: [
    { item: 'Difference engine', quantity: 1 },
    { item: 'Punch cards', quantity: 12 },
  ],
};
