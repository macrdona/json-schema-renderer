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
      current = this.schemaUtils.resolveSchema(rootSchema, current);
      const properties = current.properties;
      if (properties === undefined || properties[segment] === undefined) {
        throw new JsonSchemaRendererError(`Unable to find property schema for "${propertyId}".`);
      }

      current = properties[segment]!;
    }

    return structuredClone(this.schemaUtils.resolveSchema(rootSchema, current));
  }
}
