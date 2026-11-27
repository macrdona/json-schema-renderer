export const KitFormControlOption = {
  Label: 'label',
  HelpText: 'helpText',
  Placeholder: 'placeholder',
  Choices: 'choices',
  ChoicesSource: 'choicesSource',
  Caption: 'caption',
  AddRowLabel: 'addRowLabel',
  Columns: 'columns',
} as const;

export type KitFormControlOption = (typeof KitFormControlOption)[keyof typeof KitFormControlOption];

export const ChoiceSource = {
  Async: 'async',
  Enum: 'enum',
  Multi: 'multi',
} as const;

export type ChoiceSource = (typeof ChoiceSource)[keyof typeof ChoiceSource];

export const CHOICE_SOURCES: readonly ChoiceSource[] = [
  ChoiceSource.Async,
  ChoiceSource.Enum,
  ChoiceSource.Multi,
];

export const ControlBlurred = true;
export const ControlFocused = false;
