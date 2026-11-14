import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomContent,
  JsonSchema,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import { readInteger, readString } from '../../shared';

const DEFAULT_LEVEL = 2;
const MIN_LEVEL = 1;
const MAX_LEVEL = 6;

@Component({
  selector: 'jsr-headings',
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
      text: { type: JsonSchemaType.String },
    },
  };

  protected readonly level = computed(() => {
    const level = readInteger(this.uiElement().options, 'level', DEFAULT_LEVEL);
    return Math.min(Math.max(level, MIN_LEVEL), MAX_LEVEL);
  });
  protected readonly text = computed(() => readString(this.uiElement().options, 'text', 'Heading'));
}
