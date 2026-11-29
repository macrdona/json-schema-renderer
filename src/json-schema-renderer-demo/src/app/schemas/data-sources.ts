import {
  BindingType,
  ConditionOperator,
  ControlAction,
  ElementType,
  FormDefinition,
  JsonSchemaType,
  TriggerEvent,
  type ControlActionBinding,
  type ElementChangeBinding,
} from '@macrdona/json-schema-renderer-core';
import {
  ChoiceSource,
  DataSourceApi,
  ElementChange,
  ElementChangePayloadKey,
  KitFormControlOption,
  type DataSourceOptions,
} from '@macrdona/json-schema-renderer-kit';
import { of } from 'rxjs';
import { localized } from './localized';
import { registerAsyncSources, translationKeyOptions } from './register-data-sources';

const ControlId = {
  Department: 'department',
  Status: 'status',
  Country: 'country',
  Region: 'region',
  Channel: 'channel',
  Topics: 'topics',
} as const;

export const DataSourceDepartment = {
  Engineering: 'Engineering',
  Sales: 'Sales',
  Support: 'Support',
} as const;

export type DataSourceDepartment = (typeof DataSourceDepartment)[keyof typeof DataSourceDepartment];

export const DataSourceStatus = {
  Open: 'open',
  InProgress: 'inProgress',
  Closed: 'closed',
} as const;

export type DataSourceStatus = (typeof DataSourceStatus)[keyof typeof DataSourceStatus];

const DataSourceStatusLabel = {
  [DataSourceStatus.Open]: 'Open',
  [DataSourceStatus.InProgress]: 'In progress',
  [DataSourceStatus.Closed]: 'Closed',
} as const;

export const DataSourceCountry = {
  UnitedStates: 'United States',
  Canada: 'Canada',
} as const;

export type DataSourceCountry = (typeof DataSourceCountry)[keyof typeof DataSourceCountry];

export const DataSourceRegion = {
  California: 'California',
  NewYork: 'New York',
  Ontario: 'Ontario',
  Quebec: 'Quebec',
} as const;

export type DataSourceRegion = (typeof DataSourceRegion)[keyof typeof DataSourceRegion];

export const DataSourceChannel = {
  Email: 'email',
  Phone: 'phone',
} as const;

export type DataSourceChannel = (typeof DataSourceChannel)[keyof typeof DataSourceChannel];

const DataSourceChannelLabel = {
  [DataSourceChannel.Email]: 'Email',
  [DataSourceChannel.Phone]: 'Phone',
} as const;

export const DataSourceTopic = {
  Product: 'Product updates',
  Billing: 'Billing',
  Security: 'Security',
} as const;

export type DataSourceTopic = (typeof DataSourceTopic)[keyof typeof DataSourceTopic];

const regionsByCountry: Readonly<Record<string, readonly string[]>> = {
  [DataSourceCountry.UnitedStates]: [DataSourceRegion.California, DataSourceRegion.NewYork],
  [DataSourceCountry.Canada]: [DataSourceRegion.Ontario, DataSourceRegion.Quebec],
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

export const dataSourcesFormDefinition: FormDefinition = {
  formDataSchema: {
    type: JsonSchemaType.Object,
    title: 'Data sources',
    properties: {
      [ControlId.Department]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Department',
      },
      [ControlId.Status]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Status',
        enum: [...Object.values(DataSourceStatus)],
        enumNames: [...Object.values(DataSourceStatusLabel)],
      },
      [ControlId.Country]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Country',
      },
      [ControlId.Region]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Region',
      },
      [ControlId.Channel]: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Preferred channel',
        enum: [...Object.values(DataSourceChannel)],
        enumNames: [...Object.values(DataSourceChannelLabel)],
      },
      [ControlId.Topics]: {
        type: JsonSchemaType.Array,
        title: 'Topics',
        items: { type: JsonSchemaType.String },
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
        options: { level: 2, text: localized('Async') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: localized(
            'choicesSource async (the default) loads options from DataSourceApi.registerAsync.',
          ),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: ControlId.Department,
        controlSelector: 'dropdown',
        options: {
          label: localized('Department'),
          helpText: localized('Loaded once from an async data source.'),
        },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: { level: 2, text: localized('Enum') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: localized(
            'choicesSource enum pairs schema enum values with enumNames labels at the same index.',
          ),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: ControlId.Status,
        controlSelector: 'dropdown',
        options: {
          label: localized('Status'),
          helpText: localized('Loaded from enum and enumNames.'),
          [KitFormControlOption.ChoicesSource]: ChoiceSource.Enum,
        },
      },
      {
        elementType: ElementType.Control,
        controlId: ControlId.Channel,
        controlSelector: 'radio-group',
        options: {
          label: localized('Preferred channel'),
          helpText: localized('Radio group using the same enum source.'),
          [KitFormControlOption.ChoicesSource]: ChoiceSource.Enum,
        },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: { level: 2, text: localized('Multi') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: localized(
            'choicesSource multi loads options from DataSourceApi.registerMulti on loadChoices and valueChanged. loadChoices onInit reads the country property so region options load from initial data.',
          ),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: ControlId.Country,
        controlSelector: 'dropdown',
        options: {
          label: localized('Country'),
          helpText: localized('Async parent. Changing it reloads region options.'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: ControlId.Region,
        controlSelector: 'dropdown',
        options: {
          label: localized('Region'),
          helpText: localized('Multi child. Hidden until a country is selected.'),
          [KitFormControlOption.ChoicesSource]: ChoiceSource.Multi,
        },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'headings',
        options: { level: 2, text: localized('Async checkbox group') },
      },
      {
        elementType: ElementType.Control,
        controlId: ControlId.Topics,
        controlSelector: 'checkbox-group',
        options: {
          label: localized('Topics'),
          helpText: localized('Checkbox group loaded from an async data source.'),
        },
      },
    ],
  },
  viewModelSchema: {
    controls: [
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
    ],
  },
};

export function registerDataSourcesDemoSources(dataSourceApi: DataSourceApi): void {
  registerAsyncSources(dataSourceApi, {
    [ControlId.Department]: translationKeyOptions(Object.values(DataSourceDepartment)),
    [ControlId.Country]: translationKeyOptions(Object.values(DataSourceCountry)),
    [ControlId.Topics]: translationKeyOptions(Object.values(DataSourceTopic)),
  });

  dataSourceApi.registerMulti(ControlId.Region, (country) =>
    of(optionsFor(regionsByCountry, country)),
  );
}

export const emptyDataSourcesFormData: Record<string, unknown> = {
  [ControlId.Department]: null,
  [ControlId.Status]: null,
  [ControlId.Country]: null,
  [ControlId.Region]: null,
  [ControlId.Channel]: null,
  [ControlId.Topics]: [],
};

export const dataSourcesFormData: Record<string, unknown> = {
  [ControlId.Department]: DataSourceDepartment.Engineering,
  [ControlId.Status]: DataSourceStatus.Open,
  [ControlId.Country]: DataSourceCountry.UnitedStates,
  [ControlId.Region]: DataSourceRegion.California,
  [ControlId.Channel]: DataSourceChannel.Email,
  [ControlId.Topics]: [DataSourceTopic.Product],
};
