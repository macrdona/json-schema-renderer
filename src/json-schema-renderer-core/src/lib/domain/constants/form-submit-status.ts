export const FormSubmitStatus = {
  Valid: 'VALID',
  Invalid: 'INVALID',
} as const;

export type FormSubmitStatus = (typeof FormSubmitStatus)[keyof typeof FormSubmitStatus];
