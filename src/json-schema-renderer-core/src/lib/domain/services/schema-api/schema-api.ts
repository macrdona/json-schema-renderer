import { inject, Injectable } from '@angular/core';
import { ElementRegistryKind } from '../../constants';
import { JsonSchema } from '../../models';
import { SchemaService } from '../schema-service/schema-service';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';

@Injectable()
export class SchemaApi {
  private readonly schemaService = inject(SchemaService);
  private readonly systemConfigurationService = inject(SystemConfigurationService);

  getDataSchema(): JsonSchema {
    return this.schemaService.getDataSchema(this.systemConfigurationService.getInstanceId());
  }

  getPropertySchema(propertyId: string): JsonSchema {
    return this.schemaService.getPropertySchema(
      this.systemConfigurationService.getInstanceId(),
      propertyId,
    );
  }

  validateElementOptions(
    registryKind: ElementRegistryKind,
    selector: string,
    optionsSchema: JsonSchema,
    options: unknown,
  ): void {
    this.schemaService.validateElementOptions(registryKind, selector, optionsSchema, options);
  }
}
