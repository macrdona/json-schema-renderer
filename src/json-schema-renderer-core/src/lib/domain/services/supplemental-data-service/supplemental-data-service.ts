import { inject, Injectable } from '@angular/core';
import {
  JsonSchema,
  JsonSchemaParserError,
  JsonSchemaRendererCoreError,
  JsonSchemaType,
} from '../../models';
import { LoggerService } from '../logger-service/logger-service';
import { ReadonlyDataProcessingService } from '../readonly-data-processing-service/readonly-data-processing-service';

const MissingSchemaMessage = 'Supplemental data was provided without a supplemental data schema.';
const ObjectParseMessage = 'Unable to parse value as object.';
const AlreadyInitializedMessage = 'Supplemental data has already been initialized.';
const EmptyPropertyId = '';
const ParseWarningMessage = (propertyPath: string): string =>
  `Unable to parse supplemental data at property path "${propertyPath}".`;

@Injectable()
export class SupplementalDataService extends ReadonlyDataProcessingService {
  private readonly logger = inject(LoggerService);
  private initialized = false;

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

    this.parseData(schema, data);
    this.initialized = true;
  }

  protected override handleParseError(propertyPath: string, _error: unknown): void {
    this.logger.warn(ParseWarningMessage(propertyPath));
  }
}
