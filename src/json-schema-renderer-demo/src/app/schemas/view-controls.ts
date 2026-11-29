import {
  ElementType,
  JsonSchemaType,
  ViewDefinition,
  type UiSchema,
} from '@macrdona/json-schema-renderer-core';
import { BannerVariant, FieldCardLayout } from '@macrdona/json-schema-renderer-kit';
import { localized, localizedTableColumn } from './localized';

const cardField = (
  propertyId: string,
  label: string,
  extras: Record<string, unknown> = {},
): Record<string, unknown> => ({
  propertyId,
  label: localized(label),
  ...extras,
});

export const viewControlsDefinition: ViewDefinition = {
  viewDataSchema: {
    type: JsonSchemaType.Object,
    title: 'View controls',
    properties: {
      profile: {
        type: JsonSchemaType.Object,
        properties: {
          accountId: { type: JsonSchemaType.String },
          owner: { type: JsonSchemaType.String },
          phone: { type: [JsonSchemaType.String, JsonSchemaType.Null] },
          billingAddress: { type: JsonSchemaType.String },
        },
      },
      preferences: {
        type: JsonSchemaType.Object,
        properties: {
          channel: { type: JsonSchemaType.String },
          topics: { type: JsonSchemaType.String },
          digest: { type: JsonSchemaType.String },
        },
      },
      items: {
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
        contentSelector: 'headings',
        options: { level: 2, text: localized('Account overview') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: localized(
            'A nested layout that exercises every kit view control, content, and layout.',
          ),
        },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'banner',
        options: {
          variant: BannerVariant.Info,
          title: localized('Demo view'),
          message: localized('Use this page to inspect empty or filled read-only values.'),
        },
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'row-layout',
        elements: [
          {
            elementType: ElementType.Control,
            controlId: 'profile',
            controlSelector: 'read-only-card',
            options: {
              title: localized('Profile'),
              layout: FieldCardLayout.Columns,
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
          {
            elementType: ElementType.Control,
            controlId: 'preferences',
            controlSelector: 'read-only-card',
            options: {
              title: localized('Preferences'),
              layout: FieldCardLayout.Rows,
              fields: [
                cardField('channel', 'Preferred channel'),
                cardField('topics', 'Topics'),
                cardField('digest', 'Weekly digest'),
              ],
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
            options: { level: 3, text: localized('Line items') },
          },
          {
            elementType: ElementType.Control,
            controlId: 'items',
            controlSelector: 'read-only-table',
            options: {
              caption: localized('Current line items'),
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

export const emptyViewControlsData: Record<string, unknown> = {
  profile: {
    accountId: '',
    owner: '',
    phone: null,
    billingAddress: '',
  },
  preferences: {
    channel: '',
    topics: '',
    digest: '',
  },
  items: [],
};

export const filledViewControlsData: Record<string, unknown> = {
  profile: {
    accountId: 'ACC-20418',
    owner: 'Ada Lovelace',
    phone: null,
    billingAddress: 'Analytical Engines\n214 Water Street',
  },
  preferences: {
    channel: 'Email',
    topics: 'Product updates, Security',
    digest: 'Enabled',
  },
  items: [
    { item: 'Difference engine', quantity: 1 },
    { item: 'Punch cards', quantity: 12 },
  ],
};
