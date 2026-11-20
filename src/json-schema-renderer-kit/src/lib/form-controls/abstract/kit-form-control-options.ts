export const KitFormControlOption = {
  Label: 'label',
  HelpText: 'helpText',
  Placeholder: 'placeholder',
  Choices: 'choices',
  Caption: 'caption',
  AddRowLabel: 'addRowLabel',
  Columns: 'columns',
} as const;

export type KitFormControlOption = (typeof KitFormControlOption)[keyof typeof KitFormControlOption];

export const ControlBlurred = true;
export const ControlFocused = false;
