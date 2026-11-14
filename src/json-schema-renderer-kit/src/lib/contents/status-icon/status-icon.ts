import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomContent,
  JsonSchema,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import { readEnum, readString, StatusGlyph, StatusKind } from '../../shared';

const KINDS: readonly StatusKind[] = Object.values(StatusKind);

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
  imports: [StatusGlyph],
})
export class StatusIcon extends AbstractCustomContent {
  static readonly contentSelector = 'status-icon';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      kind: { type: JsonSchemaType.String, enum: [...KINDS] },
      message: { type: JsonSchemaType.String },
    },
  };

  protected readonly kind = computed(() =>
    readEnum(this.uiElement().options, 'kind', KINDS, StatusKind.Info),
  );
  protected readonly textClass = computed(() => TEXT_CLASS_BY_KIND[this.kind()]);
  protected readonly message = computed(() => readString(this.uiElement().options, 'message', ''));
}
