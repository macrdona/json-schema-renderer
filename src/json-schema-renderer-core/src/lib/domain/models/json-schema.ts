export const JsonSchemaType = {
  Object: 'object',
  String: 'string',
  Number: 'number',
  Boolean: 'boolean',
} as const;

export type JsonSchemaType = (typeof JsonSchemaType)[keyof typeof JsonSchemaType];

export interface JsonSchema {
  type?: JsonSchemaType;
  title?: string;
  properties?: Record<string, JsonSchema>;
  required?: readonly string[];
}
