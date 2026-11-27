import {
  BindingType,
  ConditionOperator,
  ControlAction,
  ElementType,
  FormDefinition,
  JsonSchemaType,
  TranslatableType,
  TriggerEvent,
  type ControlActionBinding,
  type ElementChangeBinding,
} from '@macrdona/json-schema-renderer-core';
import {
  BannerVariant,
  ChoiceSource,
  DataSourceApi,
  ElementChange,
  ElementChangePayloadKey,
  KitFormControlOption,
  type DataSourceOptions,
} from '@macrdona/json-schema-renderer-kit';
import { of } from 'rxjs';
import { registerAsyncSources, translationKeyOptions } from './register-data-sources';

const translationKey = (translation: string) => ({
  type: TranslatableType.TranslationKey,
  translation,
});

const ControlId = {
  HasNickname: 'hasNickname',
  Nickname: 'nickname',
  IncludeAccountNumber: 'includeAccountNumber',
  LockAccountNumber: 'lockAccountNumber',
  AccountNumber: 'accountNumber',
  IncludeShipping: 'includeShipping',
  Street: 'street',
  ShippingCity: 'shippingCity',
  PostalCode: 'postalCode',
  IncludeDeliveryNotes: 'includeDeliveryNotes',
  DeliveryNotes: 'deliveryNotes',
  Country: 'country',
  Region: 'region',
  Locality: 'locality',
} as const;

export const ElementChangeCountry = {
  UnitedStates: 'United States',
  Canada: 'Canada',
} as const;

export type ElementChangeCountry = (typeof ElementChangeCountry)[keyof typeof ElementChangeCountry];

export const ElementChangeRegion = {
  California: 'California',
  NewYork: 'New York',
  Texas: 'Texas',
  Ontario: 'Ontario',
  Quebec: 'Quebec',
  BritishColumbia: 'British Columbia',
} as const;

export type ElementChangeRegion = (typeof ElementChangeRegion)[keyof typeof ElementChangeRegion];

export const ElementChangeLocality = {
  LosAngeles: 'Los Angeles',
  SanFrancisco: 'San Francisco',
  SanDiego: 'San Diego',
  NewYorkCity: 'New York City',
  Buffalo: 'Buffalo',
  Austin: 'Austin',
  Dallas: 'Dallas',
  Toronto: 'Toronto',
  Ottawa: 'Ottawa',
  Montreal: 'Montreal',
  QuebecCity: 'Quebec City',
  Vancouver: 'Vancouver',
  Victoria: 'Victoria',
} as const;

export type ElementChangeLocality =
  (typeof ElementChangeLocality)[keyof typeof ElementChangeLocality];

const regionsByCountry: Readonly<Record<string, readonly string[]>> = {
  [ElementChangeCountry.UnitedStates]: [
    ElementChangeRegion.California,
    ElementChangeRegion.NewYork,
    ElementChangeRegion.Texas,
  ],
  [ElementChangeCountry.Canada]: [
    ElementChangeRegion.Ontario,
    ElementChangeRegion.Quebec,
    ElementChangeRegion.BritishColumbia,
  ],
};

const localitiesByRegion: Readonly<Record<string, readonly string[]>> = {
  [ElementChangeRegion.California]: [
    ElementChangeLocality.LosAngeles,
    ElementChangeLocality.SanFrancisco,
    ElementChangeLocality.SanDiego,
  ],
  [ElementChangeRegion.NewYork]: [ElementChangeLocality.NewYorkCity, ElementChangeLocality.Buffalo],
  [ElementChangeRegion.Texas]: [ElementChangeLocality.Austin, ElementChangeLocality.Dallas],
  [ElementChangeRegion.Ontario]: [ElementChangeLocality.Toronto, ElementChangeLocality.Ottawa],
  [ElementChangeRegion.Quebec]: [ElementChangeLocality.Montreal, ElementChangeLocality.QuebecCity],
  [ElementChangeRegion.BritishColumbia]: [
    ElementChangeLocality.Vancouver,
    ElementChangeLocality.Victoria,
  ],
};

function optionsFor(
  lookup: Readonly<Record<string, readonly string[]>>,
  parameter: unknown,
): DataSourceOptions {
  if (typeof parameter !== 'string') {
    return new Map();
  }

  const values = lookup[parameter];
  if (values === undefined) {
    return new Map();
  }

  return translationKeyOptions(values);
}

function changeWhenEq(
  change: ElementChange,
  propertyId: string,
  value: unknown,
): ElementChangeBinding {
  return {
    type: BindingType.ElementChange,
    change,
    rule: {
      trigger: {
        event: TriggerEvent.Always,
        watchFields: [propertyId],
      },
      condition: {
        propertyId,
        operator: ConditionOperator.Eq,
        value,
      },
    },
  };
}

function hiddenWhenEq(propertyId: string, value: unknown): ElementChangeBinding {
  return changeWhenEq(ElementChange.Hidden, propertyId, value);
}

function disabledWhenEq(propertyId: string, value: unknown): ElementChangeBinding {
  return changeWhenEq(ElementChange.Disabled, propertyId, value);
}

function loadChoicesOnInit(propertyId: string): ElementChangeBinding {
  return {
    type: BindingType.ElementChange,
    change: ElementChange.LoadChoices,
    payload: { [ElementChangePayloadKey.PropertyId]: propertyId },
    rule: {
      trigger: { event: TriggerEvent.OnInit },
      condition: { const: true },
    },
  };
}

function valueChangedOn(watchField: string): ElementChangeBinding {
  return {
    type: BindingType.ElementChange,
    change: ElementChange.ValueChanged,
    rule: {
      trigger: {
        event: TriggerEvent.OnChange,
        watchFields: [watchField],
      },
      condition: { const: true },
    },
  };
}

function clearValueOnChange(watchField: string): ControlActionBinding {
  return {
    type: BindingType.ControlAction,
    action: ControlAction.ClearValue,
    rule: {
      trigger: {
        event: TriggerEvent.OnChange,
        watchFields: [watchField],
      },
      condition: { const: true },
    },
  };
}

export const elementChangesFormDefinition: FormDefinition = {
  formDataSchema: {
    type: JsonSchemaType.Object,
    title: 'Element changes',
    properties: {
      [ControlId.HasNickname]: { type: JsonSchemaType.Boolean, title: 'I have a nickname' },
      [ControlId.Nickname]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Nickname',
      },
      [ControlId.IncludeAccountNumber]: {
        type: JsonSchemaType.Boolean,
        title: 'I have an account number',
      },
      [ControlId.LockAccountNumber]: {
        type: JsonSchemaType.Boolean,
        title: 'Lock account number',
      },
      [ControlId.AccountNumber]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Account number',
      },
      [ControlId.IncludeShipping]: {
        type: JsonSchemaType.Boolean,
        title: 'Add a shipping address',
      },
      [ControlId.Street]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Street address',
      },
      [ControlId.ShippingCity]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Shipping city',
      },
      [ControlId.PostalCode]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Postal code',
      },
      [ControlId.IncludeDeliveryNotes]: {
        type: JsonSchemaType.Boolean,
        title: 'Add delivery notes',
      },
      [ControlId.DeliveryNotes]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Delivery notes',
      },
      [ControlId.Country]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Country',
      },
      [ControlId.Region]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Region',
      },
      [ControlId.Locality]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Locality',
      },
    },
  },
  uiSchema: {
    elementType: ElementType.Layout,
    layoutSelector: 'column-layout',
    elements: [
      {
        elementType: ElementType.Content,
        contentSelector: 'banner',
        options: {
          variant: BannerVariant.Info,
          title: translationKey('Content hides with the layout'),
          message: translationKey(
            'Headings, paragraphs, and banners inside a hidden layout are hidden with the layout host. They are not destroyed.',
          ),
        },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: { level: 2, text: translationKey('Hide a control') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: translationKey(
            'The nickname field and the Nickname details content share a layout. When the field is hidden, that layout hides and the content goes with it.',
          ),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: ControlId.HasNickname,
        controlSelector: 'checkbox',
        options: { label: translationKey('I have a nickname') },
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Content,
            contentSelector: 'headings',
            options: { level: 3, text: translationKey('Nickname details') },
          },
          {
            elementType: ElementType.Content,
            contentSelector: 'paragraph',
            options: {
              text: translationKey(
                'This heading and paragraph are inside the same layout as the nickname field, so they hide with it.',
              ),
            },
          },
          {
            elementType: ElementType.Control,
            controlId: ControlId.Nickname,
            controlSelector: 'text-input',
            options: { label: translationKey('Nickname') },
          },
        ],
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: { level: 2, text: translationKey('Disable a control') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: translationKey(
            'Lock account number to disable it with a disabled element change. Uncheck I have an account number to hide it. Show it again while it is still locked: it stays disabled, and the value is kept.',
          ),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: ControlId.LockAccountNumber,
        controlSelector: 'checkbox',
        options: {
          label: translationKey('Lock account number'),
          helpText: translationKey(
            'A disabled element change. Showing the field again does not enable it if this is still checked.',
          ),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: ControlId.IncludeAccountNumber,
        controlSelector: 'checkbox',
        options: {
          label: translationKey('I have an account number'),
          helpText: translationKey(
            'Hides the account number. A disabled binding with the same conditions keeps the hidden field out of submit.',
          ),
        },
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Content,
            contentSelector: 'headings',
            options: { level: 3, text: translationKey('Account number details') },
          },
          {
            elementType: ElementType.Control,
            controlId: ControlId.AccountNumber,
            controlSelector: 'text-input',
            options: {
              label: translationKey('Account number'),
              helpText: translationKey(
                'Disabled while locked. Hidden when account number is unchecked.',
              ),
            },
          },
        ],
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: { level: 2, text: translationKey('Hide a nested layout') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: translationKey(
            'Uncheck shipping to hide the address column, including its heading and banner. The city/postal row also hides.',
          ),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: ControlId.IncludeShipping,
        controlSelector: 'checkbox',
        options: { label: translationKey('Add a shipping address') },
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Content,
            contentSelector: 'headings',
            options: { level: 3, text: translationKey('Shipping address') },
          },
          {
            elementType: ElementType.Content,
            contentSelector: 'banner',
            options: {
              variant: BannerVariant.Warning,
              title: translationKey('Shipping content hides with this layout'),
              message: translationKey(
                'This heading and banner sit inside the shipping layout, so they hide when every shipping control is hidden.',
              ),
            },
          },
          {
            elementType: ElementType.Control,
            controlId: ControlId.Street,
            controlSelector: 'text-input',
            options: { label: translationKey('Street address') },
          },
          {
            elementType: ElementType.Layout,
            layoutSelector: 'row-layout',
            elements: [
              {
                elementType: ElementType.Control,
                controlId: ControlId.ShippingCity,
                controlSelector: 'text-input',
                options: { label: translationKey('Shipping city') },
              },
              {
                elementType: ElementType.Control,
                controlId: ControlId.PostalCode,
                controlSelector: 'text-input',
                options: { label: translationKey('Postal code') },
              },
            ],
          },
          {
            elementType: ElementType.Control,
            controlId: ControlId.IncludeDeliveryNotes,
            controlSelector: 'checkbox',
            options: { label: translationKey('Add delivery notes') },
          },
          {
            elementType: ElementType.Control,
            controlId: ControlId.DeliveryNotes,
            controlSelector: 'text-input',
            options: {
              label: translationKey('Delivery notes'),
              helpText: translationKey('Hidden on its own when delivery notes are unchecked.'),
            },
          },
        ],
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: { level: 2, text: translationKey('Dependent dropdowns') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: translationKey(
            'Country reloads region choices with valueChanged. loadChoices onInit reads the country property so region options load from initial data. Region reloads locality. Clear country to hide the region/locality layout, including its heading.',
          ),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: ControlId.Country,
        controlSelector: 'dropdown',
        options: {
          label: translationKey('Country'),
          helpText: translationKey('Changing country reloads region options and clears region.'),
        },
      },
      {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [
          {
            elementType: ElementType.Content,
            contentSelector: 'headings',
            options: { level: 3, text: translationKey('Region and locality') },
          },
          {
            elementType: ElementType.Content,
            contentSelector: 'paragraph',
            options: {
              text: translationKey(
                'This heading and paragraph are inside the region/locality layout, so they hide with the dropdowns.',
              ),
            },
          },
          {
            elementType: ElementType.Layout,
            layoutSelector: 'row-layout',
            elements: [
              {
                elementType: ElementType.Control,
                controlId: ControlId.Region,
                controlSelector: 'dropdown',
                options: {
                  label: translationKey('Region'),
                  helpText: translationKey('Hidden until a country is selected.'),
                  [KitFormControlOption.ChoicesSource]: ChoiceSource.Multi,
                },
              },
              {
                elementType: ElementType.Control,
                controlId: ControlId.Locality,
                controlSelector: 'dropdown',
                options: {
                  label: translationKey('Locality'),
                  helpText: translationKey('Hidden until a region is selected.'),
                  [KitFormControlOption.ChoicesSource]: ChoiceSource.Multi,
                },
              },
            ],
          },
        ],
      },
    ],
  },
  viewModelSchema: {
    controls: [
      {
        controlId: ControlId.Nickname,
        bindings: [
          hiddenWhenEq(ControlId.HasNickname, false),
          disabledWhenEq(ControlId.HasNickname, false),
        ],
      },
      {
        controlId: ControlId.AccountNumber,
        bindings: [
          hiddenWhenEq(ControlId.IncludeAccountNumber, false),
          disabledWhenEq(ControlId.IncludeAccountNumber, false),
          disabledWhenEq(ControlId.LockAccountNumber, true),
        ],
      },
      {
        controlId: ControlId.Street,
        bindings: [
          hiddenWhenEq(ControlId.IncludeShipping, false),
          disabledWhenEq(ControlId.IncludeShipping, false),
        ],
      },
      {
        controlId: ControlId.ShippingCity,
        bindings: [
          hiddenWhenEq(ControlId.IncludeShipping, false),
          disabledWhenEq(ControlId.IncludeShipping, false),
        ],
      },
      {
        controlId: ControlId.PostalCode,
        bindings: [
          hiddenWhenEq(ControlId.IncludeShipping, false),
          disabledWhenEq(ControlId.IncludeShipping, false),
        ],
      },
      {
        controlId: ControlId.IncludeDeliveryNotes,
        bindings: [
          hiddenWhenEq(ControlId.IncludeShipping, false),
          disabledWhenEq(ControlId.IncludeShipping, false),
        ],
      },
      {
        controlId: ControlId.DeliveryNotes,
        bindings: [
          hiddenWhenEq(ControlId.IncludeShipping, false),
          disabledWhenEq(ControlId.IncludeShipping, false),
          hiddenWhenEq(ControlId.IncludeDeliveryNotes, false),
          disabledWhenEq(ControlId.IncludeDeliveryNotes, false),
        ],
      },
      {
        controlId: ControlId.Region,
        bindings: [
          hiddenWhenEq(ControlId.Country, null),
          disabledWhenEq(ControlId.Country, null),
          loadChoicesOnInit(ControlId.Country),
          valueChangedOn(ControlId.Country),
          clearValueOnChange(ControlId.Country),
        ],
      },
      {
        controlId: ControlId.Locality,
        bindings: [
          hiddenWhenEq(ControlId.Country, null),
          disabledWhenEq(ControlId.Country, null),
          hiddenWhenEq(ControlId.Region, null),
          disabledWhenEq(ControlId.Region, null),
          loadChoicesOnInit(ControlId.Region),
          valueChangedOn(ControlId.Region),
          clearValueOnChange(ControlId.Region),
        ],
      },
    ],
  },
};

export function registerElementChangesDataSources(dataSourceApi: DataSourceApi): void {
  registerAsyncSources(dataSourceApi, {
    [ControlId.Country]: translationKeyOptions([
      ElementChangeCountry.UnitedStates,
      ElementChangeCountry.Canada,
    ]),
  });

  dataSourceApi.registerMulti(ControlId.Region, (country) =>
    of(optionsFor(regionsByCountry, country)),
  );
  dataSourceApi.registerMulti(ControlId.Locality, (region) =>
    of(optionsFor(localitiesByRegion, region)),
  );
}

export const emptyElementChangesFormData: Record<string, unknown> = {
  [ControlId.HasNickname]: false,
  [ControlId.Nickname]: null,
  [ControlId.IncludeAccountNumber]: true,
  [ControlId.LockAccountNumber]: false,
  [ControlId.AccountNumber]: null,
  [ControlId.IncludeShipping]: false,
  [ControlId.Street]: null,
  [ControlId.ShippingCity]: null,
  [ControlId.PostalCode]: null,
  [ControlId.IncludeDeliveryNotes]: false,
  [ControlId.DeliveryNotes]: null,
  [ControlId.Country]: null,
  [ControlId.Region]: null,
  [ControlId.Locality]: null,
};

export const elementChangesFormData: Record<string, unknown> = {
  [ControlId.HasNickname]: false,
  [ControlId.Nickname]: null,
  [ControlId.IncludeAccountNumber]: true,
  [ControlId.LockAccountNumber]: false,
  [ControlId.AccountNumber]: 'ACC-1001',
  [ControlId.IncludeShipping]: true,
  [ControlId.Street]: '1 Market Street',
  [ControlId.ShippingCity]: 'San Francisco',
  [ControlId.PostalCode]: '94105',
  [ControlId.IncludeDeliveryNotes]: true,
  [ControlId.DeliveryNotes]: 'Leave at the front desk.',
  [ControlId.Country]: ElementChangeCountry.UnitedStates,
  [ControlId.Region]: ElementChangeRegion.California,
  [ControlId.Locality]: ElementChangeLocality.LosAngeles,
};
