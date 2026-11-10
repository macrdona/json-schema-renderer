import { Injectable } from '@angular/core';
import { JsonSchema, JsonSchemaType } from '../../models';

@Injectable()
export class FormService {
  normalize(schema: JsonSchema): JsonSchema {
    return {
      type: schema.type ?? JsonSchemaType.Object,
      title: schema.title,
      properties: schema.properties ?? {},
      required: schema.required ?? [],
    };
  }
}
