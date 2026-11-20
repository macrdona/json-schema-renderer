import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomContent,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import { readTranslatable, TranslatableOptionSchema } from '../../shared';

const TextOption = 'text';
const DefaultParagraph = 'Paragraph text.';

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
    allOf: [
      {
        properties: {
          text: TranslatableOptionSchema,
        },
      },
    ],
  };

  protected readonly text = computed(() =>
    readTranslatable(this.uiElement().options, TextOption, DefaultParagraph),
  );
}
