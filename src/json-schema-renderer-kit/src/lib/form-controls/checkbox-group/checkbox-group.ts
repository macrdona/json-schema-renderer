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
