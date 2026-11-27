import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { JsonSchema, JsonSchemaType, UiElementMap } from '@macrdona/json-schema-renderer-core';
import { readInteger } from '../../shared';
import { AbstractKitLayout } from '../abstract';

const DEFAULT_GUTTER = 3;

/**
 * Layout element that places its child elements side by side in a responsive row.
 *
 * Selector: `row-layout`
 *
 * Options:
 * - `gutter`: the spacing between child elements, from 0 to 5. Defaults to 3.
 *
 * Properties:
 * - `layoutSelector` (public, static): the selector used in the UI schema, `row-layout`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `gutterClass` (protected): a signal of the gutter class for the `gutter` option
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractKitLayout}
 */
@Component({
  selector: 'jsr-row-layout',
  templateUrl: './row-layout.html',
  styleUrl: './row-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiElementMap],
  host: {
    '[hidden]': 'isHidden()',
  },
})
export class RowLayout extends AbstractKitLayout {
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
