export const JsonSchemaType = {
  Array: 'array',
  Boolean: 'boolean',
  Integer: 'integer',
  Null: 'null',
  Number: 'number',
  Object: 'object',
  String: 'string',
  Jsonb: 'jsonb',
} as const;

export type JsonSchemaType = (typeof JsonSchemaType)[keyof typeof JsonSchemaType];

export interface JsonSchema {
  $id?: string;
  $schema?: string;
  $ref?: string;
  $comment?: string;
  title?: string;
  description?: string;
  default?: unknown;
  readOnly?: boolean;
  writeOnly?: boolean;
  examples?: unknown[];
  type?: JsonSchemaType | JsonSchemaType[];
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema | JsonSchema[];
  enum?: unknown[];
  enumNames?: string[];
  definitions?: Record<string, JsonSchema>;
  additionalProperties?: boolean | JsonSchema;
  additionalItems?: boolean | JsonSchema;
  patternProperties?: Record<string, JsonSchema>;
  dependencies?: Record<string, JsonSchema | readonly string[]>;
  allOf?: readonly JsonSchema[];
  anyOf?: readonly JsonSchema[];
  oneOf?: readonly JsonSchema[];
  not?: JsonSchema;
  if?: JsonSchema;
  then?: JsonSchema;
  else?: JsonSchema;
  const?: unknown;
  multipleOf?: number;
  maximum?: number;
  exclusiveMaximum?: number;
  minimum?: number;
  exclusiveMinimum?: number;
  maxLength?: number;
  minLength?: number;
  pattern?: string;
  maxItems?: number;
  minItems?: number;
  uniqueItems?: boolean;
  contains?: JsonSchema;
  maxProperties?: number;
  minProperties?: number;
  propertyNames?: JsonSchema;
  format?: string;
  contentMediaType?: string;
  contentEncoding?: string;
}
