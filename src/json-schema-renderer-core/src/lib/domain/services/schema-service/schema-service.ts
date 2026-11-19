import { inject, Injectable } from '@angular/core';
import Ajv, { type ValidateFunction } from 'ajv';
import { SchemaUtils } from '../schema-utils/schema-utils';
import {
  FormDefinition,
  JsonSchema,
  JsonSchemaRendererError,
  JsonSchemaType,
  SchemaValidationError,
  ViewDefinition,
} from '../../models';
import jsonSchemaMeta from '../../meta-schemas/json-schema.meta.json';
import uiSchemaMeta from '../../meta-schemas/ui-schema.meta.json';
import viewModelSchemaMeta from '../../meta-schemas/view-model-schema.meta.json';

const SchemaName = {
  JsonSchema: 'jsonSchema',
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
const PropertyPathSeparator = '.';
const UninitializedMessage = 'Schemas have not been initialized.';
const AlreadyInitializedMessage = (instanceId: string): string =>
  `Schemas for instance "${instanceId}" have already been initialized.`;
const ValidatorCompileMessage = 'Failed to compile schema validators.';
const InvalidPropertyIdMessage = (propertyId: string): string =>
  `Property id "${propertyId}" is invalid.`;
const MissingPropertySchemaMessage = (propertyId: string): string =>
  `Unable to find property schema for "${propertyId}".`;
const ArrayItemsMessage = 'Array schema items must be a single schema.';
const RootObjectTypeMessage = (schemaName: string): string =>
  `${schemaName} ${ROOT_INSTANCE_PATH} must have type "object"`;
const IndexSegmentPattern = /^\d+$/;

@Injectable({ providedIn: 'root' })
export class SchemaService {
  private readonly schemaUtils = inject(SchemaUtils);
  private readonly dataSchemas = new Map<string, JsonSchema>();
  private readonly optionValidators = new Map<string, ValidateFunction>();
  private readonly ajv = this.createAjv();
  private readonly validators = this.compileValidators();

  initialize(instanceId: string, definition: FormDefinition | ViewDefinition): void {
    if (this.dataSchemas.has(instanceId)) {
      throw new JsonSchemaRendererError(AlreadyInitializedMessage(instanceId));
    }

    this.validateSchema(SchemaName.JsonSchema, definition.jsonSchema, this.validators.jsonSchema);
    this.assertRootObjectType(SchemaName.JsonSchema, definition.jsonSchema);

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

    this.dataSchemas.set(instanceId, structuredClone(definition.jsonSchema));
  }

  getDataSchema(instanceId: string): JsonSchema {
    const dataSchema = this.dataSchemas.get(instanceId);
    if (dataSchema === undefined) {
      throw new JsonSchemaRendererError(UninitializedMessage);
    }

    return structuredClone(dataSchema);
  }

  getPropertySchema(instanceId: string, propertyId: string): JsonSchema {
    if (!this.schemaUtils.isValidPropertyId(propertyId)) {
      throw new JsonSchemaRendererError(InvalidPropertyIdMessage(propertyId));
    }
    const rootSchema = this.getDataSchema(instanceId);
    const segments = propertyId.split(PropertyPathSeparator);
    let current = rootSchema;

    for (const segment of segments) {
      current = this.schemaUtils.resolveSchema(rootSchema, current);
      const properties = current.properties;
      if (properties === undefined || properties[segment] === undefined) {
        throw new JsonSchemaRendererError(MissingPropertySchemaMessage(propertyId));
      }

      current = properties[segment]!;
    }

    return structuredClone(this.schemaUtils.resolveSchema(rootSchema, current));
  }

  getArrayPropertyItemSchema(instanceId: string, propertyId: string): JsonSchema {
    if (!this.schemaUtils.isValidIndexedPropertyId(propertyId)) {
      throw new JsonSchemaRendererError(InvalidPropertyIdMessage(propertyId));
    }
    const rootSchema = this.getDataSchema(instanceId);
    const segments = propertyId.split(PropertyPathSeparator);
    let current = rootSchema;

    for (const segment of segments) {
      current = this.schemaUtils.resolveSchema(rootSchema, current);
      if (this.isIndexSegment(segment)) {
        if (this.schemaUtils.getPropertyType(current) !== JsonSchemaType.Array) {
          throw new JsonSchemaRendererError(MissingPropertySchemaMessage(propertyId));
        }

        current = this.resolveItemsSchema(rootSchema, current);
        continue;
      }

      const properties = current.properties;
      if (properties === undefined || properties[segment] === undefined) {
        throw new JsonSchemaRendererError(MissingPropertySchemaMessage(propertyId));
      }

      current = properties[segment]!;
    }

    return structuredClone(this.schemaUtils.resolveSchema(rootSchema, current));
  }

  clear(instanceId: string): void {
    this.dataSchemas.delete(instanceId);
  }

  validateElementOptions(selector: string, optionsSchema: JsonSchema, options: unknown): void {
    let validate = this.optionValidators.get(selector);
    if (validate === undefined) {
      this.validateSchema(`optionsSchema(${selector})`, optionsSchema, this.validators.jsonSchema);
      validate = this.ajv.compile(optionsSchema);
      this.optionValidators.set(selector, validate);
    }

    this.validateSchema(`options(${selector})`, options, validate);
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
      throw new JsonSchemaRendererError(ValidatorCompileMessage);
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
      throw new JsonSchemaRendererError(RootObjectTypeMessage(schemaName));
    }
  }

  private resolveItemsSchema(rootSchema: JsonSchema, schema: JsonSchema): JsonSchema {
    const items = schema.items;
    if (items === undefined || Array.isArray(items)) {
      throw new JsonSchemaRendererError(ArrayItemsMessage);
    }

    return this.schemaUtils.resolveSchema(rootSchema, items);
  }

  private isIndexSegment(segment: string): boolean {
    return IndexSegmentPattern.test(segment);
  }
}
