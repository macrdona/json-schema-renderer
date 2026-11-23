import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomContent,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import { readInteger, readOptionalTranslatable, TranslatableOptionSchema } from '../../shared';

const DEFAULT_LEVEL = 2;
const MIN_LEVEL = 1;
const MAX_LEVEL = 6;
const LevelOption = 'level';
const TextOption = 'text';

/**
 * Content element that displays a heading.
 *
 * Selector: `headings`
 *
 * Options:
 * - `text` (required): the translatable text of the heading
 * - `level`: the heading level, from 1 to 6. Defaults to 2.
 *
 * Properties:
 * - `contentSelector` (public, static): the selector used in the UI schema, `headings`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `level` (protected): a signal of the `level` option, clamped between 1 and 6
 * - `text` (protected): a signal of the `text` option
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractCustomContent}
 */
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
    required: [TextOption],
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
    readOptionalTranslatable(this.uiElement().options, TextOption),
  );
}
