import { ConditionOperator, TriggerEvent } from '../constants';

export const BindingType = {
  ElementChange: 'elementChange',
  ControlAction: 'controlAction',
} as const;

export type BindingType = (typeof BindingType)[keyof typeof BindingType];

export const ControlAction = {
  ClearValue: 'clearValue',
  SetValue: 'setValue',
  CopyValue: 'copyValue',
  DisableControl: 'disableControl',
  EnableControl: 'enableControl',
} as const;

export type ControlAction = (typeof ControlAction)[keyof typeof ControlAction];

export interface ViewModelSchema {
  controls: readonly ViewModelControl[];
}

export interface ViewModelControl {
  controlId: string;
  bindings: readonly ViewModelBinding[];
}

export type ViewModelBinding = ElementChangeBinding | ControlActionBinding;

export interface ElementChangeBinding {
  type: typeof BindingType.ElementChange;
  change: string;
  payload?: Record<string, unknown>;
  rule: ViewModelRule;
}

export interface ControlActionBinding {
  type: typeof BindingType.ControlAction;
  action: ControlAction;
  payload?: Record<string, unknown>;
  rule: ViewModelRule;
}

export interface ViewModelRule {
  trigger: ViewModelTrigger;
  condition: ViewModelCondition;
}

export type ViewModelTrigger =
  | { event: typeof TriggerEvent.OnInit }
  | {
      event: typeof TriggerEvent.OnChange | typeof TriggerEvent.Always;
      watchFields: readonly string[];
    };

export interface SimpleCondition {
  propertyId: string;
  operator: ConditionOperator;
  value: unknown;
}

export type CompoundCondition =
  | { allOf: readonly ViewModelCondition[] }
  | { anyOf: readonly ViewModelCondition[] }
  | { not: ViewModelCondition }
  | { const: true };

export type ViewModelCondition = SimpleCondition | CompoundCondition;
