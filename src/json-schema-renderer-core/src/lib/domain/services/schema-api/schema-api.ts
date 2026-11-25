import { inject, Injectable } from '@angular/core';
import { ElementRegistryKind } from '../../constants';
import { JsonSchema } from '../../models';
import { SchemaService } from '../schema-service/schema-service';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';

/**
 * Public API used by consumers and custom elements to read the data schema of the current form or view, and to validate element options.
 */
@Injectable()
export class SchemaApi {
  readonly #schemaService = inject(SchemaService);
  readonly #systemConfigurationService = inject(SystemConfigurationService);

  /**
   * Gets the data schema of the current form (`formDataSchema`) or view (`viewDataSchema`). The returned schema is
   * frozen, cannot be modified, and has all $ref references resolved.
   *
   * @returns the data schema of the current form or view
   * @throws {JsonSchemaRendererCoreError} when the schemas have not been initialized
   */
  getDataSchema(): JsonSchema {
    return this.#schemaService.getDataSchema(this.#systemConfigurationService.getInstanceId());
  }

  /**
   * Gets the schema of a property in the data schema. The data schema is frozen and has all $ref references resolved.
   * Array index segments in the property identifier are ignored (e.g. "items.0.name" resolves to the "name" property
   * of the array items schema).
   *
   * @param propertyId - the property identifier
   * @returns the property schema
   * @see SchemaUtils
   * @throws {InvalidPropertyIdError} when the property identifier is invalid or does not match a property in the data schema
   * @throws {JsonSchemaRendererCoreError} when the schemas have not been initialized
   * @throws {JsonSchemaTypeError} when a schema along the property path has a missing or invalid type, or is not of type object when looking up a nested property
   * @throws {JsonSchemaPropertyError} when an array schema along the property path does not declare a single items schema
   */
  getPropertySchema(propertyId: string): JsonSchema {
    return this.#schemaService.getPropertySchema(
      this.#systemConfigurationService.getInstanceId(),
      propertyId,
    );
  }

  /**
   * Validates the options of a custom element against its options schema. The options schema is validated and compiled on first use,
   * and cached per registry kind and selector.
   *
   * @param registryKind - the kind of element registry the element belongs to
   * @param selector - the selector of the custom element
   * @param optionsSchema - the schema used to validate the options
   * @param options - the options to validate
   * @throws {SchemaValidationError} when the options schema is not a valid schema, or the options do not conform to the options schema
   */
  validateElementOptions(
    registryKind: ElementRegistryKind,
    selector: string,
    optionsSchema: JsonSchema,
    options: unknown,
  ): void {
    this.#schemaService.validateElementOptions(registryKind, selector, optionsSchema, options);
  }
}
