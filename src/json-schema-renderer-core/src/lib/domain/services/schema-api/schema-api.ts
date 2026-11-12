import { inject, Injectable } from '@angular/core';
import { JsonSchema, JsonSchemaRendererError } from '../../models';
import { SchemaService } from '../schema-service/schema-service';
import { SchemaUtils } from '../schema-utils/schema-utils';

@Injectable()
export class SchemaApi {
  private readonly schemaService = inject(SchemaService);
  private readonly schemaUtils = inject(SchemaUtils);

  getDataSchema(): JsonSchema {
    return this.schemaService.getDataSchema();
  }

  getPropertySchema(propertyId: string): JsonSchema {
    const rootSchema = this.schemaService.getDataSchema();
    const segments = propertyId.split('.');
    let current = rootSchema;

    for (const segment of segments) {
      current = this.dereference(rootSchema, current);
      const properties = current.properties;
      if (properties === undefined || properties[segment] === undefined) {
        throw new JsonSchemaRendererError(`Unable to find property schema for "${propertyId}".`);
      }

      current = properties[segment]!;
    }

    return this.dereference(rootSchema, current);
  }

  private dereference(rootSchema: JsonSchema, schema: JsonSchema): JsonSchema {
    if (schema.$ref === undefined) {
      return schema;
    }

    return this.schemaUtils.resolveRef(rootSchema, schema.$ref);
  }
}
