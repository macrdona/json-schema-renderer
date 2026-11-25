import { inject, Injectable } from '@angular/core';
import Ajv, { type ValidateFunction } from 'ajv';
import { ElementRegistryKind } from '../../constants';
import {
  FormDefinition,
  InvalidPropertyIdError,
  JsonSchema,
  JsonSchemaRendererCoreError,
  JsonSchemaType,
  SchemaValidationError,
  ViewDefinition,
} from '../../models';
import jsonSchemaMeta from '../../meta-schemas/json-schema.meta.json';
import uiSchemaMeta from '../../meta-schemas/ui-schema.meta.json';
import viewModelSchemaMeta from '../../meta-schemas/view-model-schema.meta.json';
import { SchemaUtils } from '../schema-utils/schema-utils';

const SchemaName = {
  FormDataSchema: 'formDataSchema',
  ViewDataSchema: 'viewDataSchema',
  SupplementalDataSchema: 'supplementalDataSchema',
  UiSchema: 'uiSchema',
  ViewModelSchema: 'viewModelSchema',
} as const;

type SchemaName = (typeof SchemaName)[keyof typeof SchemaName];

const SchemaMetaId = {
  JsonSchema: 'http://json-schema.macrdona/draft-01/schema#',
  UiSchema: 'http://ui-schema.macrdona/draft-01/schema#',
  ViewModelSchema: 'http://view-model-schema.macrdona/draft-01/schema#',
} as const;

const ROOT_INSTANCE_PATH = '(root)';
const UninitializedMessage = 'Schemas have not been initialized.';
const AlreadyInitializedMessage = (instanceId: string): string =>
  `Schemas for instance "${instanceId}" have already been initialized.`;
const ValidatorCompileMessage = 'Failed to compile schema validators.';
const InvalidPropertyIdMessage = (propertyId: string): string =>
  `Property id "${propertyId}" is invalid.`;
const RootObjectTypeMessage = (schemaName: string): string =>
  `${schemaName} ${ROOT_INSTANCE_PATH} must have type "object"`;

/**
 * This is an app-wide service that validates form and view definition schemas against the library meta-schemas, and caches the
 * dereferenced data schema of each form or view instance by its instance identifier.
 */
@Injectable({ providedIn: 'root' })
export class SchemaService {
  private readonly schemaUtils = inject(SchemaUtils);
  private readonly dataSchemas = new Map<string, JsonSchema>();
  private readonly optionValidators = new Map<ElementRegistryKind, Map<string, ValidateFunction>>();
  private readonly ajv = this.createAjv();
  private readonly validators = this.compileValidators();

  /**
   * Validates the schemas in a form or view definition and caches a frozen copy of the data schema for the instance.
   * Every $ref in the data schema is resolved before the schema is frozen, so the cached schema is an acyclic tree that
   * does not require further $ref resolution. Recursive definitions are rejected. The data schema and supplemental data
   * schema must have a root of type object.
   *
   * @param instanceId - the identifier of the form or view instance
   * @param definition - the form or view definition containing the schemas to validate
   * @see clear
   * @see SchemaUtils
   * @throws {JsonSchemaRendererCoreError} when the schemas for the instance have already been initialized
   * @throws {SchemaValidationError} when a schema does not conform to its meta-schema, or the data schema or supplemental data schema root is not of type object
   * @throws {JsonSchemaRefResolutionError} when a $ref in the data schema cannot be resolved, is circular, or is recursive
   */
  initialize(instanceId: string, definition: FormDefinition | ViewDefinition): void {
    if (this.dataSchemas.has(instanceId)) {
      throw new JsonSchemaRendererCoreError(AlreadyInitializedMessage(instanceId));
    }

    const { dataSchema, schemaName } = this.getDataSchemaFromDefinition(definition);
    this.validateSchema(schemaName, dataSchema, this.validators.jsonSchema);
    this.assertRootObjectType(schemaName, dataSchema);

    if (definition.supplementalDataSchema !== undefined) {
      this.validateSchema(
        SchemaName.SupplementalDataSchema,
        definition.supplementalDataSchema,
        this.validators.jsonSchema,
      );
      this.assertRootObjectType(
        SchemaName.SupplementalDataSchema,
        definition.supplementalDataSchema,
      );
    }

    this.validateSchema(SchemaName.UiSchema, definition.uiSchema, this.validators.uiSchema);

    if (definition.viewModelSchema !== undefined) {
      this.validateSchema(
        SchemaName.ViewModelSchema,
        definition.viewModelSchema,
        this.validators.viewModelSchema,
      );
    }

    this.dataSchemas.set(instanceId, this.freezeSchema(dataSchema));
  }

  /**
   * Returns a cloned, fully dereferenced copy of the schema without mutating the caller's schema.
   * The result is an acyclic tree; recursive definitions throw.
   *
   * @param schema - the schema to clone and dereference
   * @returns a cloned schema with every $ref inlined
   * @see SchemaUtils.dereferenceSchema
   * @throws {JsonSchemaRefResolutionError} when a $ref cannot be resolved, is circular, or is recursive
   */
  cloneAndDereferenceSchema(schema: JsonSchema): JsonSchema {
    return this.schemaUtils.dereferenceSchema(structuredClone(schema));
  }

  /**
   * Returns the cached data schema for a form or view instance. The returned schema is frozen, acyclic, and has all
   * $ref references resolved.
   *
   * @param instanceId - the identifier of the form or view instance
   * @returns the data schema for the instance
   * @throws {JsonSchemaRendererCoreError} when the schemas for the instance have not been initialized
   */
  getDataSchema(instanceId: string): JsonSchema {
    const dataSchema = this.dataSchemas.get(instanceId);
    if (dataSchema === undefined) {
      throw new JsonSchemaRendererCoreError(UninitializedMessage);
    }

    return dataSchema;
  }

  /**
   * Returns the schema for a property from the cached dereferenced data schema.
   * Array index segments in the property identifier are ignored when traversing array items.
   *
   * @param instanceId - the identifier of the form or view instance
   * @param propertyId - the identifier of the property
   * @returns the property schema
   * @see SchemaUtils
   * @throws {InvalidPropertyIdError} when the property identifier is invalid or does not match a property in the data schema
   * @throws {JsonSchemaRendererCoreError} when the schemas for the instance have not been initialized
   * @throws {JsonSchemaTypeError} when a schema along the property path has a missing or invalid type, or is not of type object when looking up a nested property
   * @throws {JsonSchemaPropertyError} when an array schema along the property path does not declare a single items schema
   */
  getPropertySchema(instanceId: string, propertyId: string): JsonSchema {
    if (!this.schemaUtils.isValidIndexedPropertyId(propertyId)) {
      throw new InvalidPropertyIdError(InvalidPropertyIdMessage(propertyId), propertyId);
    }

    return this.schemaUtils.resolvePropertySchema(this.getDataSchema(instanceId), propertyId);
  }

  /**
   * Clears the cached schemas for a form or view instance. Expected to be called when the instance is destroyed.
   *
   * @param instanceId - the identifier of the form or view instance
   * @see initialize
   */
  clear(instanceId: string): void {
    this.dataSchemas.delete(instanceId);
  }

  /**
   * Validates element options against their schema. The options schema is validated and compiled on first use, and the compiled
   * validator is cached per registry kind and selector.
   *
   * @param registryKind - the kind of element registry
   * @param selector - the element selector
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
    let validators = this.optionValidators.get(registryKind);
    if (validators === undefined) {
      validators = new Map<string, ValidateFunction>();
      this.optionValidators.set(registryKind, validators);
    }

    let validate = validators.get(selector);
    if (validate === undefined) {
      this.validateSchema(`optionsSchema(${selector})`, optionsSchema, this.validators.jsonSchema);
      validate = this.ajv.compile(optionsSchema);
      validators.set(selector, validate);
    }

    this.validateSchema(`options(${selector})`, options, validate);
  }

  private freezeSchema(schema: JsonSchema): JsonSchema {
    const dereferenced = this.cloneAndDereferenceSchema(schema);
    this.deepFreeze(dereferenced);
    return dereferenced;
  }

  private getDataSchemaFromDefinition(definition: FormDefinition | ViewDefinition): {
    dataSchema: JsonSchema;
    schemaName: SchemaName;
  } {
    if (this.isFormDefinition(definition)) {
      return {
        dataSchema: definition.formDataSchema,
        schemaName: SchemaName.FormDataSchema,
      };
    }

    return {
      dataSchema: definition.viewDataSchema,
      schemaName: SchemaName.ViewDataSchema,
    };
  }

  private isFormDefinition(
    definition: FormDefinition | ViewDefinition,
  ): definition is FormDefinition {
    return SchemaName.FormDataSchema in definition;
  }

  private deepFreeze(value: unknown, visited: WeakSet<object> = new WeakSet<object>()): void {
    if (value === null || typeof value !== 'object' || visited.has(value)) {
      return;
    }

    visited.add(value);
    Object.freeze(value);

    if (Array.isArray(value)) {
      for (const entry of value) {
        this.deepFreeze(entry, visited);
      }
      return;
    }

    for (const entry of Object.values(value as Record<string, unknown>)) {
      this.deepFreeze(entry, visited);
    }
  }

  private createAjv(): Ajv {
    return new Ajv({
      allErrors: true,
      strict: true,
      allowUnionTypes: true,
      validateFormats: false,
    });
  }

  private compileValidators(): {
    jsonSchema: ValidateFunction;
    uiSchema: ValidateFunction;
    viewModelSchema: ValidateFunction;
  } {
    this.ajv.addSchema(jsonSchemaMeta);
    this.ajv.addSchema(uiSchemaMeta);
    this.ajv.addSchema(viewModelSchemaMeta);

    const jsonSchema = this.ajv.getSchema(SchemaMetaId.JsonSchema);
    const uiSchema = this.ajv.getSchema(SchemaMetaId.UiSchema);
    const viewModelSchema = this.ajv.getSchema(SchemaMetaId.ViewModelSchema);

    if (!jsonSchema || !uiSchema || !viewModelSchema) {
      throw new SchemaValidationError(ValidatorCompileMessage);
    }

    return { jsonSchema, uiSchema, viewModelSchema };
  }

  private validateSchema(schemaName: string, schema: unknown, validate: ValidateFunction): void {
    const valid = validate(schema);
    if (valid) {
      return;
    }

    throw new SchemaValidationError(schemaName, validate.errors ?? []);
  }

  private assertRootObjectType(schemaName: SchemaName, schema: JsonSchema): void {
    if (schema.type !== JsonSchemaType.Object) {
      throw new SchemaValidationError(RootObjectTypeMessage(schemaName));
    }
  }
}
