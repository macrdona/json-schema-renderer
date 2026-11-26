import {
  ElementType,
  FormDefinition,
  JsonSchemaType,
  TranslatableType,
  ViewDefinition,
} from '@macrdona/json-schema-renderer-core';
import { DataSourceApi } from '@macrdona/json-schema-renderer-kit';
import { ToggleSectionId, ToggleSectionTitle } from '../constants';
import { registerAsyncSources, translationKeyOptions } from './register-data-sources';

const translationKey = (translation: string) => ({
  type: TranslatableType.TranslationKey,
  translation,
});

const tableColumn = (propertyId: string, label: string) => ({
  propertyId,
  label: translationKey(label),
});

const cardField = (propertyId: string, label: string, extras: Record<string, unknown> = {}) => ({
  propertyId,
  label: translationKey(label),
  ...extras,
});

const PreferenceChoice = {
  Email: 'Email',
  Sms: 'SMS',
  Push: 'Push',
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

export interface ToggleSectionFixture {
  readonly id: (typeof ToggleSectionId)[keyof typeof ToggleSectionId];
  readonly title: string;
  readonly viewDefinition: ViewDefinition;
  readonly viewData?: Record<string, unknown>;
  readonly formDefinition: FormDefinition;
  readonly formData: Record<string, unknown>;
}

export const toggleSections: readonly ToggleSectionFixture[] = [
  {
    id: ToggleSectionId.Profile,
    title: ToggleSectionTitle.Profile,
    viewDefinition: {
      viewDataSchema: {
        type: JsonSchemaType.Object,
        properties: {
          details: {
            type: JsonSchemaType.Object,
            properties: {
              accountId: { type: JsonSchemaType.String },
              owner: { type: JsonSchemaType.String },
              phone: { type: [JsonSchemaType.String, JsonSchemaType.Null] },
              billingAddress: { type: JsonSchemaType.String },
            },
          },
        },
      },
      uiSchema: {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Content,
            contentSelector: 'paragraph',
            options: {
              text: translationKey('Read-only profile fields for the account owner.'),
            },
          },
          {
            elementType: ElementType.Control,
            controlId: 'details',
            controlSelector: 'read-only-card',
            options: {
              title: ToggleSectionTitle.Profile,
              layout: 'columns',
              columns: 2,
              fields: [
                cardField('accountId', 'Account ID', { monospace: true }),
                cardField('owner', 'Owner'),
                cardField('phone', 'Phone'),
                cardField('billingAddress', 'Billing address', {
                  multiline: true,
                  span: 'all',
                }),
              ],
            },
          },
        ],
      },
    },
    viewData: {
      details: {
        accountId: 'ACC-20418',
        owner: 'Priya Raman',
        phone: null,
        billingAddress: 'Harbor Street Cafe\n214 Water Street',
      },
    },
    formDefinition: {
      formDataSchema: {
        type: JsonSchemaType.Object,
        properties: {
          firstName: { type: JsonSchemaType.String },
          lastName: { type: JsonSchemaType.String },
          email: { type: JsonSchemaType.String },
        },
      },
      uiSchema: {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Layout,
            layoutSelector: 'row-layout',
            elements: [
              {
                elementType: ElementType.Control,
                controlId: 'firstName',
                controlSelector: 'text-input',
                options: { label: translationKey('First name') },
              },
              {
                elementType: ElementType.Control,
                controlId: 'lastName',
                controlSelector: 'text-input',
                options: { label: translationKey('Last name') },
              },
            ],
          },
          {
            elementType: ElementType.Control,
            controlId: 'email',
            controlSelector: 'text-input',
            options: { label: translationKey('Email address') },
          },
        ],
      },
    },
    formData: {
      firstName: 'Priya',
      lastName: 'Raman',
      email: 'priya@example.com',
    },
  },
  {
    id: ToggleSectionId.Preferences,
    title: ToggleSectionTitle.Preferences,
    viewDefinition: {
      viewDataSchema: {
        type: JsonSchemaType.Object,
        properties: {
          detailsRows: {
            type: JsonSchemaType.Object,
            properties: {
              channel: { type: JsonSchemaType.String },
              topics: { type: JsonSchemaType.String },
              digest: { type: JsonSchemaType.String },
            },
          },
        },
      },
      uiSchema: {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Content,
            contentSelector: 'paragraph',
            options: {
              text: translationKey('Notification preferences shown as a field card.'),
            },
          },
          {
            elementType: ElementType.Control,
            controlId: 'detailsRows',
            controlSelector: 'read-only-card',
            options: {
              title: ToggleSectionTitle.Preferences,
              layout: 'rows',
              fields: [
                cardField('channel', 'Preferred channel'),
                cardField('topics', 'Topics'),
                cardField('digest', 'Weekly digest'),
              ],
            },
          },
        ],
      },
    },
    viewData: {
      detailsRows: {
        channel: PreferenceChoice.Email,
        topics: `${TopicChoice.Product}, ${TopicChoice.Security}`,
        digest: 'Enabled',
      },
    },
    formDefinition: {
      formDataSchema: {
        type: JsonSchemaType.Object,
        properties: {
          channel: { type: JsonSchemaType.String },
          topics: { type: JsonSchemaType.Array, items: { type: JsonSchemaType.String } },
          digest: { type: JsonSchemaType.Boolean },
        },
      },
      uiSchema: {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Control,
            controlId: 'channel',
            controlSelector: 'radio-group',
            options: {
              label: translationKey('Preferred channel'),
            },
          },
          {
            elementType: ElementType.Control,
            controlId: 'topics',
            controlSelector: 'checkbox-group',
            options: {
              label: translationKey('Topics'),
            },
          },
          {
            elementType: ElementType.Control,
            controlId: 'digest',
            controlSelector: 'checkbox',
            options: { label: translationKey('Send a weekly digest') },
          },
        ],
      },
    },
    formData: {
      channel: PreferenceChoice.Email,
      topics: [TopicChoice.Product, TopicChoice.Security],
      digest: true,
    },
  },
  {
    id: ToggleSectionId.LineItems,
    title: ToggleSectionTitle.LineItems,
    viewDefinition: {
      viewDataSchema: {
        type: JsonSchemaType.Object,
        properties: {
          summary: {
            type: JsonSchemaType.Array,
            items: {
              type: JsonSchemaType.Object,
              properties: {
                item: { type: JsonSchemaType.String },
                quantity: { type: JsonSchemaType.Integer },
              },
            },
          },
        },
      },
      uiSchema: {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Content,
            contentSelector: 'paragraph',
            options: { text: translationKey('Read-only summary of current line items.') },
          },
          {
            elementType: ElementType.Control,
            controlId: 'summary',
            controlSelector: 'read-only-table',
            options: {
              caption: translationKey('Current line items'),
              columns: [tableColumn('item', 'Item'), tableColumn('quantity', 'Qty')],
            },
          },
        ],
      },
    },
    viewData: {
      summary: [
        { item: 'Starter kit', quantity: 2 },
        { item: 'Support hours', quantity: 5 },
      ],
    },
    formDefinition: {
      formDataSchema: {
        type: JsonSchemaType.Object,
        properties: {
          country: { type: JsonSchemaType.String },
          items: {
            type: JsonSchemaType.Array,
            items: {
              type: JsonSchemaType.Object,
              properties: {
                item: { type: JsonSchemaType.String },
                quantity: { type: JsonSchemaType.Integer, default: 1 },
              },
            },
          },
        },
      },
      uiSchema: {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Control,
            controlId: 'country',
            controlSelector: 'dropdown',
            options: {
              label: translationKey('Ship to country'),
            },
          },
          {
            elementType: ElementType.Control,
            controlId: 'items',
            controlSelector: 'editable-table',
            options: {
              caption: translationKey('Editable line items for this order.'),
              columns: [tableColumn('item', 'Item'), tableColumn('quantity', 'Qty')],
            },
          },
        ],
      },
    },
    formData: {
      country: CountryChoice.Canada,
      items: [
        { item: 'Starter kit', quantity: 2 },
        { item: 'Support hours', quantity: 5 },
      ],
    },
  },
];

export function registerToggleSectionsDataSources(dataSourceApi: DataSourceApi): void {
  registerAsyncSources(dataSourceApi, {
    channel: translationKeyOptions(Object.values(PreferenceChoice)),
    topics: translationKeyOptions(Object.values(TopicChoice)),
    country: translationKeyOptions(Object.values(CountryChoice)),
  });
}
