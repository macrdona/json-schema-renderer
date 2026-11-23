import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomContent,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import {
  readEnum,
  readOptionalTranslatable,
  StatusGlyph,
  StatusKind,
  TranslatableOptionSchema,
} from '../../shared';

const KINDS: readonly StatusKind[] = Object.values(StatusKind);
const KindOption = 'kind';
const MessageOption = 'message';

const TEXT_CLASS_BY_KIND: Record<StatusKind, string> = {
  [StatusKind.Info]: 'text-info',
  [StatusKind.Warning]: 'text-warning',
  [StatusKind.Success]: 'text-success',
  [StatusKind.Error]: 'text-danger',
};

/**
 * Content element that displays a status icon followed by a short message.
 *
 * Selector: `status-icon`
 *
 * Options:
 * - `kind`: one of info, warning, success, or error. Defaults to info.
 * - `message`: the translatable message displayed next to the icon
 *
 * Properties:
 * - `contentSelector` (public, static): the selector used in the UI schema, `status-icon`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `kind` (protected): a signal of the `kind` option
 * - `textClass` (protected): a signal of the text color class for the kind
 * - `message` (protected): a signal of the `message` option
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractCustomContent}
 */
@Component({
  selector: 'jsr-status-icon',
  templateUrl: './status-icon.html',
  styleUrl: './status-icon.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatusGlyph, TranslatePipe],
})
export class StatusIcon extends AbstractCustomContent {
  static readonly contentSelector = 'status-icon';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      kind: { type: JsonSchemaType.String, enum: [...KINDS] },
    },
    allOf: [
      {
        properties: {
          message: TranslatableOptionSchema,
        },
      },
    ],
  };

  protected readonly kind = computed(() =>
    readEnum(this.uiElement().options, KindOption, KINDS, StatusKind.Info),
  );
  protected readonly textClass = computed(() => TEXT_CLASS_BY_KIND[this.kind()]);
  protected readonly message = computed(() =>
    readOptionalTranslatable(this.uiElement().options, MessageOption),
  );
}
