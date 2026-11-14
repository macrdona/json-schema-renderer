import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomLayout,
  JsonSchema,
  JsonSchemaType,
  UiElementMap,
} from '@macrdona/json-schema-renderer-core';
import { readInteger } from '../../shared';

const DEFAULT_GUTTER = 3;

@Component({
  selector: 'jsr-row-layout',
  templateUrl: './row-layout.html',
  styleUrl: './row-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiElementMap],
})
export class RowLayout extends AbstractCustomLayout {
  static readonly layoutSelector = 'row-layout';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      gutter: { type: JsonSchemaType.Integer, minimum: 0, maximum: 5 },
    },
  };

  protected readonly gutterClass = computed(
    () => `g-${readInteger(this.uiElement().options, 'gutter', DEFAULT_GUTTER)}`,
  );
}
