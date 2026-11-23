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

/**
 * This is a per-instance service that parses and stores the data displayed in a view. Unlike forms, view data is read-only,
 * and any value that fails to parse against its property schema stops the view from initializing.
 */
@Injectable()
export class ViewDataService extends ReadonlyDataProcessingService {
  private readonly schemaService = inject(SchemaService);
  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private initialized = false;

  /**
   * Parses the view data against the data schema of the current view.
   *
   * @param data - the view data
   * @throws {JsonSchemaRendererCoreError} when the view data has already been initialized, or the schemas have not been initialized
   * @throws {JsonSchemaParserError} when the data or root schema is not an object, or a value cannot be parsed against its property schema
   * @throws {JsonSchemaTypeError} when a property schema has a missing or invalid type
   * @throws {JsonSchemaPropertyError} when an array schema does not declare a single items schema
   * @throws {JsonSchemaRefResolutionError} when a $ref in the schema cannot be resolved or is circular
   */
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
