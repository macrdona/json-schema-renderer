import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { JsonSchema, JsonSchemaType, UiElementMap } from '@macrdona/json-schema-renderer-core';
import { readInteger } from '../../shared';
import { AbstractKitLayout } from '../abstract';

const DEFAULT_GAP = 3;

/**
 * Layout element that stacks its child elements vertically.
 *
 * Selector: `column-layout`
 *
 * Options:
 * - `gap`: the spacing between child elements, from 0 to 5. Defaults to 3.
 *
 * Properties:
 * - `layoutSelector` (public, static): the selector used in the UI schema, `column-layout`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `gapClass` (protected): a signal of the gap class for the `gap` option
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractKitLayout}
 */
@Component({
  selector: 'jsr-column-layout',
  templateUrl: './column-layout.html',
  styleUrl: './column-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiElementMap],
  host: {
    '[hidden]': 'isHidden()',
  },
})
export class ColumnLayout extends AbstractKitLayout {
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
