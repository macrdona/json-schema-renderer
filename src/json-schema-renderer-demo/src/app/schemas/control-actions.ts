import {
  BindingType,
  ConditionOperator,
  ControlAction,
  ElementType,
  FormDefinition,
  JsonSchemaType,
  TriggerEvent,
} from '@macrdona/json-schema-renderer-core';
import { DataSourceApi, ElementChange } from '@macrdona/json-schema-renderer-kit';
import { localized } from './localized';
import { registerAsyncSources, translationKeyOptions } from './register-data-sources';

export const EmploymentType = {
  FullTime: 'Full time',
  PartTime: 'Part time',
} as const;

export type EmploymentType = (typeof EmploymentType)[keyof typeof EmploymentType];

export const ControlActionDemoValue = {
  StatusReady: 'ready',
} as const;

export const controlActionsFormDefinition: FormDefinition = {
  formDataSchema: {
    type: JsonSchemaType.Object,
    title: 'Control actions',
    properties: {
      employmentType: { type: JsonSchemaType.String, title: 'Employment type' },
      hoursPerWeek: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Hours per week',
      },
      usePreferredName: { type: JsonSchemaType.Boolean, title: 'Use preferred name' },
      preferredName: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Preferred name',
      },
      displayName: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Display name',
      },
      status: {
        type: [JsonSchemaType.String, JsonSchemaType.Null],
        title: 'Status',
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
        options: { level: 2, text: localized('Employment and naming') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: localized(
            'Exercises setValue, clearValue, copyValue, disableControl, and enableControl. Prefer hidden and disabled element changes to disable a control.',
          ),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'status',
        controlSelector: 'text-input',
        options: {
          label: localized('Status'),
          helpText: localized('Set to "ready" on init via setValue.'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'employmentType',
        controlSelector: 'radio-group',
        options: {
          label: localized('Employment type'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'hoursPerWeek',
        controlSelector: 'text-input',
        options: {
          label: localized('Hours per week'),
          helpText: localized('Enabled for part time; cleared and disabled otherwise.'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'usePreferredName',
        controlSelector: 'checkbox',
        options: { label: localized('Use preferred name') },
      },
      {
        elementType: ElementType.Control,
        controlId: 'preferredName',
        controlSelector: 'text-input',
        options: { label: localized('Preferred name') },
      },
      {
        elementType: ElementType.Control,
        controlId: 'displayName',
        controlSelector: 'text-input',
        options: {
          label: localized('Display name'),
          helpText: localized('Copied from preferred name when the checkbox is checked.'),
        },
      },
    ],
  },
  viewModelSchema: {
    controls: [
      {
        controlId: 'status',
        bindings: [
          {
            type: BindingType.ControlAction,
            action: ControlAction.SetValue,
            payload: { value: ControlActionDemoValue.StatusReady },
            rule: {
              trigger: { event: TriggerEvent.OnInit },
              condition: { const: true },
            },
          },
        ],
      },
      {
        controlId: 'hoursPerWeek',
        bindings: [
          {
            type: BindingType.ElementChange,
            change: ElementChange.Disabled,
            rule: {
              trigger: {
                event: TriggerEvent.Always,
                watchFields: ['employmentType'],
              },
              condition: {
                propertyId: 'employmentType',
                operator: ConditionOperator.Ne,
                value: EmploymentType.PartTime,
              },
            },
          },
          {
            type: BindingType.ControlAction,
            action: ControlAction.DisableControl,
            rule: {
              trigger: {
                event: TriggerEvent.Always,
                watchFields: ['employmentType'],
              },
              condition: {
                propertyId: 'employmentType',
                operator: ConditionOperator.Ne,
                value: EmploymentType.PartTime,
              },
            },
          },
          {
            type: BindingType.ControlAction,
            action: ControlAction.EnableControl,
            rule: {
              trigger: {
                event: TriggerEvent.OnChange,
                watchFields: ['employmentType'],
              },
              condition: {
                propertyId: 'employmentType',
                operator: ConditionOperator.Eq,
                value: EmploymentType.PartTime,
              },
            },
          },
          {
            type: BindingType.ControlAction,
            action: ControlAction.ClearValue,
            rule: {
              trigger: {
                event: TriggerEvent.OnChange,
                watchFields: ['employmentType'],
              },
              condition: {
                propertyId: 'employmentType',
                operator: ConditionOperator.Ne,
                value: EmploymentType.PartTime,
              },
            },
          },
        ],
      },
      {
        controlId: 'displayName',
        bindings: [
          {
            type: BindingType.ControlAction,
            action: ControlAction.CopyValue,
            payload: { controlId: 'preferredName' },
            rule: {
              trigger: {
                event: TriggerEvent.OnChange,
                watchFields: ['usePreferredName', 'preferredName'],
              },
              condition: {
                propertyId: 'usePreferredName',
                operator: ConditionOperator.Eq,
                value: true,
              },
            },
          },
          {
            type: BindingType.ControlAction,
            action: ControlAction.ClearValue,
            rule: {
              trigger: {
                event: TriggerEvent.OnChange,
                watchFields: ['usePreferredName'],
              },
              condition: {
                propertyId: 'usePreferredName',
                operator: ConditionOperator.Eq,
                value: false,
              },
            },
          },
        ],
      },
    ],
  },
};

export function registerControlActionsDataSources(dataSourceApi: DataSourceApi): void {
  registerAsyncSources(dataSourceApi, {
    employmentType: translationKeyOptions([EmploymentType.FullTime, EmploymentType.PartTime]),
  });
}

export const emptyControlActionsFormData: Record<string, unknown> = {
  hoursPerWeek: null,
  usePreferredName: false,
  preferredName: null,
  displayName: null,
  status: null,
};

export const controlActionsFormData: Record<string, unknown> = {
  employmentType: EmploymentType.FullTime,
  hoursPerWeek: null,
  usePreferredName: false,
  preferredName: null,
  displayName: null,
  status: null,
};
