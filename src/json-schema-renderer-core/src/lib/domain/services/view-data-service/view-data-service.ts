import { inject, Injectable } from '@angular/core';
import { JsonSchema, JsonSchemaRendererError } from '../../models';
import { ReadonlyDataProcessingService } from '../readonly-data-processing-service/readonly-data-processing-service';
import { SchemaService } from '../schema-service/schema-service';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';

const ObjectParseMessage = 'Unable to parse value as object.';

@Injectable()
export class ViewDataService extends ReadonlyDataProcessingService {
  private readonly schemaService = inject(SchemaService);
  private readonly systemConfigurationService = inject(SystemConfigurationService);

  initialize(data: Record<string, unknown> | null | undefined): void {
    const source = data ?? {};
    if (!this.isPlainObject(source)) {
      throw new JsonSchemaRendererError(ObjectParseMessage);
    }

    this.parseData(this.getRootDataSchema(), source);
  }

  protected override handleParseError(_propertyPath: string, error: unknown): void {
    throw error;
  }

  private getRootDataSchema(): JsonSchema {
    return this.schemaService.getDataSchema(this.systemConfigurationService.getInstanceId());
  }
}
