export const FormControlEventType = {
  ValueChange: 'valueChange',
  StatusChange: 'statusChange',
  TouchedChange: 'touchedChange',
  PristineChange: 'pristineChange',
  FormSubmit: 'formSubmit',
} as const;

export type FormControlEventType = (typeof FormControlEventType)[keyof typeof FormControlEventType];
