import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomContent,
  JsonSchema,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import { readString } from '../../shared';

@Component({
  selector: 'jsr-paragraph',
  templateUrl: './paragraph.html',
  styleUrl: './paragraph.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Paragraph extends AbstractCustomContent {
  static readonly contentSelector = 'paragraph';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      text: { type: JsonSchemaType.String },
    },
  };

  protected readonly text = computed(() =>
    readString(this.uiElement().options, 'text', 'Paragraph text.'),
  );
}
