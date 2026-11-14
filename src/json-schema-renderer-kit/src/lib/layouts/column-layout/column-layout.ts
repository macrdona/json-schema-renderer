import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomLayout,
  JsonSchema,
  JsonSchemaType,
  UiElementMap,
} from '@macrdona/json-schema-renderer-core';
import { readInteger } from '../../shared';

const DEFAULT_GAP = 3;

@Component({
  selector: 'jsr-column-layout',
  templateUrl: './column-layout.html',
  styleUrl: './column-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiElementMap],
})
export class ColumnLayout extends AbstractCustomLayout {
  static readonly layoutSelector = 'column-layout';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      gap: { type: JsonSchemaType.Integer, minimum: 0, maximum: 5 },
    },
  };

  protected readonly gapClass = computed(
    () => `gap-${readInteger(this.uiElement().options, 'gap', DEFAULT_GAP)}`,
  );
}
