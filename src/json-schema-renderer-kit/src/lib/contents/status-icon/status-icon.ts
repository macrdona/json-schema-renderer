import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomContent,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import {
  readEnum,
  readTranslatable,
  StatusGlyph,
  StatusKind,
  TranslatableOptionSchema,
} from '../../shared';

const KINDS: readonly StatusKind[] = Object.values(StatusKind);
const KindOption = 'kind';
const MessageOption = 'message';
const EmptyString = '';

const TEXT_CLASS_BY_KIND: Record<StatusKind, string> = {
  [StatusKind.Info]: 'text-info',
  [StatusKind.Warning]: 'text-warning',
  [StatusKind.Success]: 'text-success',
  [StatusKind.Error]: 'text-danger',
};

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
    readTranslatable(this.uiElement().options, MessageOption, EmptyString),
  );
}
