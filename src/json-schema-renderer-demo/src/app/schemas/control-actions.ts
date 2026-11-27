import {
  BindingType,
  ConditionOperator,
  ControlAction,
  ElementType,
  FormDefinition,
  JsonSchemaType,
  TranslatableType,
  TriggerEvent,
} from '@macrdona/json-schema-renderer-core';
import { DataSourceApi } from '@macrdona/json-schema-renderer-kit';
import { registerAsyncSources, translationKeyOptions } from './register-data-sources';

const translationKey = (translation: string) => ({
  type: TranslatableType.TranslationKey,
  translation,
});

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
        options: { level: 2, text: translationKey('Employment and naming') },
      },
      {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
        options: {
          text: translationKey(
            'Exercises setValue, clearValue, copyValue, disableControl, and enableControl.',
          ),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'status',
        controlSelector: 'text-input',
        options: {
          label: translationKey('Status'),
          helpText: translationKey('Set to "ready" on init via setValue.'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'employmentType',
        controlSelector: 'radio-group',
        options: {
          label: translationKey('Employment type'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'hoursPerWeek',
        controlSelector: 'text-input',
        options: {
          label: translationKey('Hours per week'),
          helpText: translationKey('Enabled for part time; cleared and disabled otherwise.'),
        },
      },
      {
        elementType: ElementType.Control,
        controlId: 'usePreferredName',
        controlSelector: 'checkbox',
        options: { label: translationKey('Use preferred name') },
      },
      {
        elementType: ElementType.Control,
        controlId: 'preferredName',
        controlSelector: 'text-input',
        options: { label: translationKey('Preferred name') },
      },
      {
        elementType: ElementType.Control,
        controlId: 'displayName',
        controlSelector: 'text-input',
        options: {
          label: translationKey('Display name'),
          helpText: translationKey('Copied from preferred name when the checkbox is checked.'),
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

export const controlActionsFormData: Record<string, unknown> = {
  employmentType: EmploymentType.FullTime,
  hoursPerWeek: null,
  usePreferredName: false,
  preferredName: null,
  displayName: null,
  status: null,
};
