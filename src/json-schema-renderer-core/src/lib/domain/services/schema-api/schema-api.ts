import { inject, Injectable } from '@angular/core';
import { ElementRegistryKind } from '../../constants';
import { JsonSchema } from '../../models';
import { LoggerService } from '../logger-service/logger-service';
import { SchemaService } from '../schema-service/schema-service';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';

const ElementOptionsValidationMessage = (registryKind: string, selector: string): string =>
  `Element options for ${registryKind} selector "${selector}" failed validation.`;
const DataSchemaLookupMessage = 'Unable to read the data schema.';
const PropertySchemaLookupMessage = (propertyId: string): string =>
  `Unable to resolve property schema for "${propertyId}".`;

@Injectable()
export class SchemaApi {
  private readonly schemaService = inject(SchemaService);
  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private readonly logger = inject(LoggerService);

  getDataSchema(): JsonSchema {
    try {
      return this.schemaService.getDataSchema(this.systemConfigurationService.getInstanceId());
    } catch (error) {
      this.logger.error(DataSchemaLookupMessage);
      throw error;
    }
  }

  getPropertySchema(propertyId: string): JsonSchema {
    try {
      return this.schemaService.getPropertySchema(
        this.systemConfigurationService.getInstanceId(),
        propertyId,
      );
    } catch (error) {
      this.logger.error(PropertySchemaLookupMessage(propertyId));
      throw error;
    }
  }

  validateElementOptions(
    registryKind: ElementRegistryKind,
    selector: string,
    optionsSchema: JsonSchema,
    options: unknown,
  ): void {
    try {
      this.schemaService.validateElementOptions(registryKind, selector, optionsSchema, options);
    } catch (error) {
      this.logger.error(ElementOptionsValidationMessage(registryKind, selector));
      throw error;
    }
  }
}
