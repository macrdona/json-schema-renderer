import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ElementChangeEvent,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import { ElementChange, ElementChangePayloadKey } from '../../constants';
import { readTranslatable, TranslatableOptionSchema } from '../../shared';
import { isRequiredProperty } from '../../validators/validator-utils';
import {
  AbstractKitChoiceFormControl,
  ChoiceSource,
  CHOICE_SOURCES,
  KitFormControlOption,
} from '../abstract';

const EmptyString = '';
const DefaultNoSelectionLabel = 'No Selection';
const MissingMultiDataSourceMessage = (controlId: string): string =>
  `No multi data source is registered for control "${controlId}".`;
const MissingLoadChoicesPropertyIdMessage = (controlId: string): string =>
  `loadChoices for control "${controlId}" requires a string payload propertyId.`;
const FailedMultiDataSourceMessage = (controlId: string, error: unknown): string =>
  `Failed to load choices from the multi data source for control "${controlId}": ${
    error instanceof Error ? error.message : String(error)
  }`;

/**
 * Form control that displays a select element bound to a string property. Selecting the empty option clears the value.
 *
 * Selector: `dropdown`
 * Compatible schema types: string
 *
 * Options:
 * - `label`: the translatable label of the control. Defaults to the control identifier.
 * - `helpText`: the translatable help text displayed below the control
 * - `placeholder`: the translatable label of the empty option. Defaults to "No Selection".
 * - `choicesSource`: `async` (the default) loads choices from a registered async data source; `multi` loads choices from a
 *   registered multi data source on `loadChoices` and `valueChanged`; `enum` pairs the property schema `enum` values with
 *   `enumNames` labels.
 *
 * Element changes:
 * - `hidden`: hides the dropdown without destroying it. The value is kept.
 * - `disabled`: disables the dropdown through the form API. The control stays disabled while any disabled entry remains. Pair a
 *   disabled binding with the same trigger and conditions as a hidden binding to keep a hidden dropdown out of submit.
 * - `loadChoices`: when `choicesSource` is `multi`, loads choices from the control's multi data source using the current value of
 *   the payload `propertyId`, and clears the control value when it is not in the new choice set. Use an `onInit` trigger so
 *   dependent options load from the initial form data. A data source error is logged and does not throw.
 * - `valueChanged`: when `choicesSource` is `multi`, loads choices from the control's multi data source, using the payload `value`
 *   when provided, otherwise the watched field's current value, and clears the control value when it is not in the new choice set.
 *   A data source error is logged and does not throw.
 *
 * Properties:
 * - `controlSelector` (public, static): the selector used in the UI schema, `dropdown`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `compatibleSchemaTypes` (protected): the schema types the control's property can have: string
 * - `isPropertyRequired` (protected): a signal of whether the property is required by the data schema
 * - `emptyOptionLabel` (protected): a signal of the `placeholder` option, used as the label of the empty option
 * - `choices` (protected): a signal of the resolved choices
 * - `selectedValue` (protected): a signal of the selected value, or an empty string when nothing is selected
 *
 * Methods:
 * - `onChange(event)` (protected): marks the control as dirty and sets or clears its value
 * - `onElementChange(event)` (protected): loads multi data source choices when a loadChoices or valueChanged event is received
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractKitChoiceFormControl}
 */
@Component({
  selector: 'jsr-dropdown',
  imports: [TranslatePipe],
  templateUrl: './dropdown.html',
  styleUrl: './dropdown.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[hidden]': 'isHidden()',
  },
})
export class Dropdown extends AbstractKitChoiceFormControl {
  static readonly controlSelector = 'dropdown';

  protected override readonly compatibleSchemaTypes = [JsonSchemaType.String];

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      [KitFormControlOption.Label]: TranslatableOptionSchema,
      [KitFormControlOption.HelpText]: TranslatableOptionSchema,
      [KitFormControlOption.Placeholder]: TranslatableOptionSchema,
      [KitFormControlOption.ChoicesSource]: {
        type: JsonSchemaType.String,
        enum: [...CHOICE_SOURCES],
      },
    },
  };

  protected readonly isPropertyRequired = computed(() =>
    isRequiredProperty(this.schemaApi.getDataSchema(), this.controlId()),
  );
  protected readonly emptyOptionLabel = computed(() =>
    readTranslatable(
      this.uiElement().options,
      KitFormControlOption.Placeholder,
      DefaultNoSelectionLabel,
    ),
  );
  protected readonly selectedValue = computed(() => {
    const value = this.controlValue();
    return typeof value === 'string' ? value : EmptyString;
  });
  private dataSourceRequest = 0;

  /**
   * Records the element change and, when `choicesSource` is `multi` and a loadChoices or valueChanged event is met, loads
   * choices from the control's multi data source.
   *
   * @param event - the element change event targeting this control
   * @throws {MissingControlError} when the payload property or watched field is not a form control
   * @throws {InvalidPropertyIdError} when the payload property or watched field is not a valid indexed property identifier
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  protected override onElementChange(event: ElementChangeEvent): void {
    super.onElementChange(event);
    if (event.change !== ElementChange.LoadChoices && event.change !== ElementChange.ValueChanged) {
      return;
    }

    this.onMultiSourceChange(event);
  }

  private onMultiSourceChange(event: ElementChangeEvent): void {
    if (!event.conditionMet || this.choicesSource() !== ChoiceSource.Multi) {
      return;
    }

    const parameter = this.resolveMultiParameter(event);
    if (parameter === undefined) {
      return;
    }

    const controlId = this.controlId();
    const source = this.dataSourceApi.getMulti(controlId, parameter);
    if (source === undefined) {
      this.logger.warn(MissingMultiDataSourceMessage(controlId), event.correlationId);
      return;
    }

    const request = ++this.dataSourceRequest;
    source.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (options) => {
        if (request !== this.dataSourceRequest) {
          return;
        }

        this.setChoicesFromDataSource(options);
      },
      error: (error: unknown) => {
        this.logger.error(FailedMultiDataSourceMessage(controlId, error), event.correlationId);
      },
    });
  }

  private resolveMultiParameter(event: ElementChangeEvent): unknown {
    if (event.change === ElementChange.LoadChoices) {
      const propertyId = event.payload?.[ElementChangePayloadKey.PropertyId];
      if (typeof propertyId !== 'string') {
        this.logger.warn(
          MissingLoadChoicesPropertyIdMessage(this.controlId()),
          event.correlationId,
        );
        return undefined;
      }

      return this.formDataApi.getValue(propertyId);
    }

    const payloadValue = event.payload?.[ElementChangePayloadKey.Value];
    if (payloadValue !== undefined) {
      return payloadValue;
    }

    if (event.watchedField !== null) {
      return this.formDataApi.getValue(event.watchedField);
    }

    return undefined;
  }

  protected onChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    const controlId = this.controlId();
    this.formDataApi.markAsDirty(controlId);
    if (value.length === 0) {
      this.formDataApi.clearValue(controlId);
      return;
    }

    this.formDataApi.updateValue(controlId, value);
  }
}
