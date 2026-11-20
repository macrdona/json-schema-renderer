import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomContent,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import { readInteger, readTranslatable, TranslatableOptionSchema } from '../../shared';

const DEFAULT_LEVEL = 2;
const MIN_LEVEL = 1;
const MAX_LEVEL = 6;
const LevelOption = 'level';
const TextOption = 'text';
const DefaultHeading = 'Heading';

@Component({
  selector: 'jsr-headings',
  imports: [TranslatePipe],
  templateUrl: './headings.html',
  styleUrl: './headings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Headings extends AbstractCustomContent {
  static readonly contentSelector = 'headings';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      level: { type: JsonSchemaType.Integer, minimum: MIN_LEVEL, maximum: MAX_LEVEL },
    },
    allOf: [
      {
        properties: {
          text: TranslatableOptionSchema,
        },
      },
    ],
  };

  protected readonly level = computed(() => {
    const level = readInteger(this.uiElement().options, LevelOption, DEFAULT_LEVEL);
    return Math.min(Math.max(level, MIN_LEVEL), MAX_LEVEL);
  });
  protected readonly text = computed(() =>
    readTranslatable(this.uiElement().options, TextOption, DefaultHeading),
  );
}
