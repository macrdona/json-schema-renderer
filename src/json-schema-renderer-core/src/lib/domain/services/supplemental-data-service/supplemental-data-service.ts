import { inject, Injectable } from '@angular/core';
import { JsonSchema, JsonSchemaRendererError } from '../../models';
import { LoggerService } from '../logger-service/logger-service';
import { ReadonlyDataProcessingService } from '../readonly-data-processing-service/readonly-data-processing-service';

const MissingSchemaMessage = 'Supplemental data was provided without a supplemental data schema.';
const ObjectParseMessage = 'Unable to parse value as object.';
const ParseWarningMessage = (propertyPath: string): string =>
  `Unable to parse supplemental data at property path "${propertyPath}".`;

@Injectable()
export class SupplementalDataService extends ReadonlyDataProcessingService {
  private readonly logger = inject(LoggerService);

  initialize(
    schema: JsonSchema | undefined,
    data: Record<string, unknown> | null | undefined,
  ): void {
    if (data === undefined || data === null) {
      return;
    }

    if (schema === undefined) {
      throw new JsonSchemaRendererError(MissingSchemaMessage);
    }

    if (!this.isPlainObject(data)) {
      throw new JsonSchemaRendererError(ObjectParseMessage);
    }

    this.parseData(schema, data);
  }

  protected override handleParseError(propertyPath: string, _error: unknown): void {
    this.logger.warn(ParseWarningMessage(propertyPath));
  }
}
