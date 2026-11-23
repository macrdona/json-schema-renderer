import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { JsonSchema, JsonSchemaType, TranslatePipe } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../../errors';
import {
  ChoiceOptionSchema,
  readChoiceArray,
  TranslatableOptionSchema,
  type KitChoice,
} from '../../shared';
import { primaryType, resolveItemsSchema } from '../../validators/validator-utils';
import { AbstractKitSimpleFormControl, KitFormControlOption } from '../abstract';

const EMPTY_CHOICES: readonly KitChoice[] = [];
const MIN_CHOICES = 1;
const CompatibleItemSchemaTypes = [JsonSchemaType.String] as const;
const MissingItemsTypeLabel = 'unknown';
const IncompatibleItemsSchemaTypeMessage = (controlId: string, type: string): string =>
  `Control "${controlId}" array items have schema type "${type}" which is incompatible with [${CompatibleItemSchemaTypes.join(', ')}].`;

/**
 * Form control that displays a group of checkboxes bound to an array of strings. Checking a choice adds its value to the array,
 * and unchecking it removes the value.
 *
 * Selector: `checkbox-group`
 * Compatible schema types: array with string items
 *
 * Options:
 * - `choices` (required): the choices of the group, each with a `value` and a translatable `label`, with at least one choice
 * - `label`: the translatable label of the control. Defaults to the control identifier.
 * - `helpText`: the translatable help text displayed below the control
 *
 * Properties:
 * - `controlSelector` (public, static): the selector used in the UI schema, `checkbox-group`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `compatibleSchemaTypes` (protected): the schema types the control's property can have: array
 * - `choices` (protected): a signal of the `choices` option
 * - `selected` (protected): a signal of the selected choice values
 *
 * Methods:
 * - `validateSchemaTypeCompatibility(controlId)` (protected): also checks that the array items are of type string
 * - `isSelected(choice)` (protected): checks whether a choice value is selected
 * - `onChange(choice, event)` (protected): marks the control as dirty and adds or removes the choice value
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractKitSimpleFormControl}
 */
@Component({
  selector: 'jsr-checkbox-group',
  imports: [TranslatePipe],
  templateUrl: './checkbox-group.html',
  styleUrl: './checkbox-group.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxGroup extends AbstractKitSimpleFormControl {
  static readonly controlSelector = 'checkbox-group';

  protected override readonly compatibleSchemaTypes = [JsonSchemaType.Array];

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    required: [KitFormControlOption.Choices],
    properties: {
      choices: {
        type: JsonSchemaType.Array,
        minItems: MIN_CHOICES,
        items: ChoiceOptionSchema,
      },
    },
    allOf: [
      {
        properties: {
          label: TranslatableOptionSchema,
          helpText: TranslatableOptionSchema,
        },
      },
    ],
  };

  protected readonly choices = computed(() =>
    readChoiceArray(this.uiElement().options, KitFormControlOption.Choices, EMPTY_CHOICES),
  );
  protected readonly selected = computed(() => {
    const value = this.controlValue();
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter((entry): entry is string => typeof entry === 'string');
  });

  protected override validateSchemaTypeCompatibility(controlId: string): void {
    super.validateSchemaTypeCompatibility(controlId);

    const schema = this.schemaApi.getPropertySchema(controlId);
    const items = resolveItemsSchema(schema, this.schemaApi.getDataSchema());
    const itemType = items === null ? null : primaryType(items);
    if (
      itemType === null ||
      !(CompatibleItemSchemaTypes as readonly JsonSchemaType[]).includes(itemType)
    ) {
      const typeLabel = itemType ?? (items === null ? MissingItemsTypeLabel : String(items.type));
      throw new JsonSchemaRendererKitError(
        IncompatibleItemsSchemaTypeMessage(controlId, typeLabel),
      );
    }
  }

  protected isSelected(choice: string): boolean {
    return this.selected().includes(choice);
  }

  protected onChange(choice: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const controlId = this.controlId();
    this.formDataApi.markAsDirty(controlId);

    if (checked) {
      if (!this.isSelected(choice)) {
        this.formDataApi.addArrayValue(controlId, choice);
      }
      return;
    }

    const index = this.arrayValues().indexOf(choice);
    if (index >= 0) {
      this.formDataApi.removeArrayValue(controlId, index);
    }
  }

  private arrayValues(): unknown[] {
    const value = this.controlValue();
    return Array.isArray(value) ? value : [];
  }
}
