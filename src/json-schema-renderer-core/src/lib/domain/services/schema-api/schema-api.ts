import { inject, Injectable } from '@angular/core';
import { JsonSchema, JsonSchemaRendererError } from '../../models';
import { SchemaService } from '../schema-service/schema-service';
import { SchemaUtils } from '../schema-utils/schema-utils';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';

@Injectable()
export class SchemaApi {
  private readonly schemaService = inject(SchemaService);
  private readonly schemaUtils = inject(SchemaUtils);
  private readonly systemConfigurationService = inject(SystemConfigurationService);

  getDataSchema(): JsonSchema {
    return this.schemaService.getDataSchema(this.systemConfigurationService.getInstanceId());
  }

  getPropertySchema(propertyId: string): JsonSchema {
    const rootSchema = this.getDataSchema();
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
