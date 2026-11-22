import { inject, Injectable } from '@angular/core';
import {
  JsonSchema,
  JsonSchemaParserError,
  JsonSchemaRendererCoreError,
  JsonSchemaType,
} from '../../models';
import { ReadonlyDataProcessingService } from '../readonly-data-processing-service/readonly-data-processing-service';
import { SchemaService } from '../schema-service/schema-service';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';

const ObjectParseMessage = 'Unable to parse value as object.';
const AlreadyInitializedMessage = 'View data has already been initialized.';
const EmptyPropertyId = '';

@Injectable()
export class ViewDataService extends ReadonlyDataProcessingService {
  private readonly schemaService = inject(SchemaService);
  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private initialized = false;

  initialize(data: Record<string, unknown> | null | undefined): void {
    if (this.initialized) {
      throw new JsonSchemaRendererCoreError(AlreadyInitializedMessage);
    }

    const source = data ?? {};
    if (!this.isPlainObject(source)) {
      throw new JsonSchemaParserError(ObjectParseMessage, EmptyPropertyId, JsonSchemaType.Object);
    }

    this.parseData(this.getRootDataSchema(), source);
    this.initialized = true;
  }

  protected override handleParseError(_propertyPath: string, error: unknown): void {
    throw error;
  }

  private getRootDataSchema(): JsonSchema {
    return this.schemaService.getDataSchema(this.systemConfigurationService.getInstanceId());
  }
}
