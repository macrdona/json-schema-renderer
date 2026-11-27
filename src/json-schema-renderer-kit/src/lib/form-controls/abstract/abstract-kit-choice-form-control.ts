import { computed, Directive, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { JsonSchema, JsonSchemaType, TranslatableType } from '@macrdona/json-schema-renderer-core';
import { Subscription } from 'rxjs';
import { DataSourceOptions } from '../../domain/models';
import { DataSourceApi } from '../../domain/services';
import { readEnum, type KitChoice } from '../../shared';
import { getItemsSchema, primaryType } from '../../validators/validator-utils';
import { AbstractKitSimpleFormControl } from './abstract-kit-simple-form-control';
import { CHOICE_SOURCES, ChoiceSource, KitFormControlOption } from './kit-form-control-options';

const EMPTY_CHOICES: readonly KitChoice[] = [];
const MismatchedEnumNamesMessage = (controlId: string): string =>
  `Control "${controlId}" enum and enumNames must have the same length.`;
const FailedAsyncDataSourceMessage = (controlId: string, error: unknown): string =>
  `Failed to load choices from the async data source for control "${controlId}": ${
    error instanceof Error ? error.message : String(error)
  }`;

/**
 * Converts a data source option map into the choice list rendered by kit choice controls.
 *
 * @param options - the map of option values to translatable labels
 * @returns the choices in insertion order
 */
export function toKitChoices(options: DataSourceOptions): readonly KitChoice[] {
  return Array.from(options.entries()).map(([value, label]) => ({ value, label }));
}

/**
 * Base class for kit form controls whose options come from a registered {@link DataSourceApi} source or from the property schema
 * `enum` / `enumNames`. The {@link KitFormControlOption.ChoicesSource} option selects exactly one source: `async` (the default)
 * subscribes to the registered async data source, `multi` leaves choices empty until a `loadChoices` or `valueChanged` event loads
 * them from the registered multi data source, and `enum` pairs each `enum` value with the `enumNames` label at the same index.
 *
 * Properties:
 * - `choices` (protected): a signal of the resolved choices, or an empty list when none are available
 * - `choicesSource` (protected): a signal of whether choices are loaded from an async data source, a multi data source, or schema
 *   enum values
 *
 * Methods:
 * - `setChoicesFromDataSource(options)` (protected): replaces the resolved choices with the given data source options and clears
 *   the control value when it is not in the new choice set
 * - `loadChoicesFromSchemaEnum()` (protected): loads choices from the property schema `enum` and `enumNames`
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractKitSimpleFormControl}
 */
@Directive()
export abstract class AbstractKitChoiceFormControl extends AbstractKitSimpleFormControl {
  protected readonly dataSourceApi = inject(DataSourceApi);
  protected readonly choices = signal<readonly KitChoice[]>(EMPTY_CHOICES);
  protected readonly choicesSource = computed(() =>
    readEnum(
      this.uiElement().options,
      KitFormControlOption.ChoicesSource,
      CHOICE_SOURCES,
      ChoiceSource.Async,
    ),
  );

  constructor() {
    super();

    effect((onCleanup) => {
      const source = this.choicesSource();
      if (source === ChoiceSource.Enum) {
        this.choices.set(this.loadChoicesFromSchemaEnum());
        return;
      }

      if (source === ChoiceSource.Multi) {
        return;
      }

      const subscription = this.subscribeToAsyncSource();
      onCleanup(() => subscription?.unsubscribe());
    });
  }

  /**
   * Replaces the resolved choices with the options emitted by a data source. When the current control value is not in the new
   * choice set, the value is cleared.
   *
   * @param options - the map of option values to translatable labels
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  protected setChoicesFromDataSource(options: DataSourceOptions): void {
    const choices = toKitChoices(options);
    this.choices.set(choices);
    if (!this.isCurrentValueAllowed(choices)) {
      this.formDataApi.clearValue(this.controlId());
    }
  }

  /**
   * Loads choices from the property schema by pairing each `enum` value with the `enumNames` label at the same index. Array
   * properties use the items schema. When the two arrays are missing or not the same length, a warning is logged and no choices
   * are returned.
   *
   * @returns the paired choices, or an empty list when `enum` and `enumNames` cannot be paired
   * @throws {InvalidPropertyIdError} when the control identifier is invalid or does not match a property in the data schema
   * @throws {JsonSchemaRendererCoreError} when the schemas have not been initialized
   * @throws {JsonSchemaTypeError} when a schema along the property path has a missing or invalid type
   * @throws {JsonSchemaPropertyError} when an array schema along the property path does not declare a single items schema
   */
  protected loadChoicesFromSchemaEnum(): readonly KitChoice[] {
    const controlId = this.controlId();
    const schema = this.enumSourceSchema(controlId);
    const enumValues = schema.enum;
    const enumNames = schema.enumNames;
    if (
      !Array.isArray(enumValues) ||
      !Array.isArray(enumNames) ||
      enumValues.length !== enumNames.length
    ) {
      this.logger.warn(MismatchedEnumNamesMessage(controlId));
      return EMPTY_CHOICES;
    }

    return enumValues.map((value, index) => ({
      value: String(value),
      label: { type: TranslatableType.TranslationKey, translation: String(enumNames[index]) },
    }));
  }

  private isCurrentValueAllowed(choices: readonly KitChoice[]): boolean {
    const value = this.formDataApi.getValue(this.controlId());
    const allowed = new Set(choices.map((choice) => choice.value));
    if (value === null || value === undefined || value === '') {
      return true;
    }

    if (typeof value === 'string') {
      return allowed.has(value);
    }

    if (Array.isArray(value)) {
      return value.every((item) => typeof item === 'string' && allowed.has(item));
    }

    return false;
  }

  private enumSourceSchema(controlId: string): JsonSchema {
    const schema = this.schemaApi.getPropertySchema(controlId);
    if (primaryType(schema) === JsonSchemaType.Array) {
      return getItemsSchema(schema) ?? schema;
    }

    return schema;
  }

  private subscribeToAsyncSource(): Subscription | undefined {
    const source = this.dataSourceApi.getAsync(this.controlId());
    if (source === undefined) {
      this.choices.set(EMPTY_CHOICES);
      return undefined;
    }

    return source.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (options) => {
        this.choices.set(toKitChoices(options));
      },
      error: (error: unknown) => {
        this.logger.error(FailedAsyncDataSourceMessage(this.controlId(), error));
      },
    });
  }
}
