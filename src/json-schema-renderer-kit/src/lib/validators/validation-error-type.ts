export const ValidationErrorType = {
  Type: 'type',
  Required: 'required',
  MinLength: 'minLength',
  MaxLength: 'maxLength',
  Pattern: 'pattern',
  Minimum: 'minimum',
  Maximum: 'maximum',
  ExclusiveMinimum: 'exclusiveMinimum',
  ExclusiveMaximum: 'exclusiveMaximum',
  MultipleOf: 'multipleOf',
  MinItems: 'minItems',
  MaxItems: 'maxItems',
  UniqueItems: 'uniqueItems',
  Enum: 'enum',
  Const: 'const',
  Format: 'format',
} as const;

export type ValidationErrorType = (typeof ValidationErrorType)[keyof typeof ValidationErrorType];
