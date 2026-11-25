import { inject, Injectable } from '@angular/core';
import {
  JsonSchema,
  JsonSchemaParserError,
  JsonSchemaRendererCoreError,
  JsonSchemaType,
} from '../../models';
import { LoggerService } from '../logger-service/logger-service';
import { ReadonlyDataProcessingService } from '../readonly-data-processing-service/readonly-data-processing-service';
import { SchemaService } from '../schema-service/schema-service';

const MissingSchemaMessage = 'Supplemental data was provided without a supplemental data schema.';
const ObjectParseMessage = 'Unable to parse value as object.';
const AlreadyInitializedMessage = 'Supplemental data has already been initialized.';
const EmptyPropertyId = '';
const ParseWarningMessage = (propertyPath: string): string =>
  `Unable to parse supplemental data at property path "${propertyPath}".`;

/**
 * This is a per-instance service that parses and stores the supplemental data of a form or view. Supplemental data is read-only
 * data that is not rendered, but can be referenced by view model conditions. Values that fail to parse against their property schema
 * are omitted and logged as warnings.
 */
@Injectable()
export class SupplementalDataService extends ReadonlyDataProcessingService {
  private readonly logger = inject(LoggerService);
  private readonly schemaService = inject(SchemaService);
  private initialized = false;

  /**
   * Parses the supplemental data against the supplemental data schema. Nothing is parsed when no data is provided.
   *
   * @param schema - the supplemental data schema as provided in the form or view definition
   * @param data - the supplemental data
   * @throws {JsonSchemaRendererCoreError} when the supplemental data has already been initialized, or data is provided without a schema
   * @throws {JsonSchemaParserError} when the data or the root of the schema is not an object
   * @throws {JsonSchemaTypeError} when the root of the schema has a missing or invalid type
   * @throws {JsonSchemaRefResolutionError} when a $ref in the schema cannot be resolved, is circular, or is recursive
   */
  initialize(
    schema: JsonSchema | undefined,
    data: Record<string, unknown> | null | undefined,
  ): void {
    if (this.initialized) {
      throw new JsonSchemaRendererCoreError(AlreadyInitializedMessage);
    }

    if (data === undefined || data === null) {
      this.initialized = true;
      return;
    }

    if (schema === undefined) {
      throw new JsonSchemaRendererCoreError(MissingSchemaMessage);
    }

    if (!this.isPlainObject(data)) {
      throw new JsonSchemaParserError(ObjectParseMessage, EmptyPropertyId, JsonSchemaType.Object);
    }

    this.parseData(this.schemaService.cloneAndDereferenceSchema(schema), data);
    this.initialized = true;
  }

  protected override handleParseError(propertyPath: string, _error: unknown): void {
    this.logger.warn(ParseWarningMessage(propertyPath));
  }
}
