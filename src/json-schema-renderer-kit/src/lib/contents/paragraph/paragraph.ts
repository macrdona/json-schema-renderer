import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomContent,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import { readOptionalTranslatable, TranslatableOptionSchema } from '../../shared';

const TextOption = 'text';

/**
 * Content element that displays a paragraph of text.
 *
 * Selector: `paragraph`
 *
 * Options:
 * - `text` (required): the translatable text of the paragraph
 *
 * Properties:
 * - `contentSelector` (public, static): the selector used in the UI schema, `paragraph`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `text` (protected): a signal of the `text` option
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractCustomContent}
 */
@Component({
  selector: 'jsr-paragraph',
  imports: [TranslatePipe],
  templateUrl: './paragraph.html',
  styleUrl: './paragraph.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Paragraph extends AbstractCustomContent {
  static readonly contentSelector = 'paragraph';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    required: [TextOption],
    allOf: [
      {
        properties: {
          text: TranslatableOptionSchema,
        },
      },
    ],
  };

  protected readonly text = computed(() =>
    readOptionalTranslatable(this.uiElement().options, TextOption),
  );
}
