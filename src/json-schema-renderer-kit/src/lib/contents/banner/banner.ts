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

export const BannerVariant = {
  Info: 'info',
  Warning: 'warning',
  Success: 'success',
  Danger: 'danger',
} as const;

export type BannerVariant = (typeof BannerVariant)[keyof typeof BannerVariant];

const VARIANTS: readonly BannerVariant[] = Object.values(BannerVariant);

const GLYPH_BY_VARIANT: Record<BannerVariant, StatusKind> = {
  [BannerVariant.Info]: StatusKind.Info,
  [BannerVariant.Warning]: StatusKind.Warning,
  [BannerVariant.Success]: StatusKind.Success,
  [BannerVariant.Danger]: StatusKind.Error,
};

const VariantOption = 'variant';
const TitleOption = 'title';
const MessageOption = 'message';
const ALERT_ROLE = 'alert';
const STATUS_ROLE = 'status';

@Component({
  selector: 'jsr-banner',
  templateUrl: './banner.html',
  styleUrl: './banner.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatusGlyph, TranslatePipe],
})
export class Banner extends AbstractCustomContent {
  static readonly contentSelector = 'banner';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    required: [TitleOption, MessageOption],
    properties: {
      variant: { type: JsonSchemaType.String, enum: [...VARIANTS] },
    },
    allOf: [
      {
        properties: {
          title: TranslatableOptionSchema,
          message: TranslatableOptionSchema,
        },
      },
    ],
  };

  protected readonly variant = computed(() =>
    readEnum(this.uiElement().options, VariantOption, VARIANTS, BannerVariant.Info),
  );
  protected readonly glyph = computed(() => GLYPH_BY_VARIANT[this.variant()]);
  protected readonly role = computed(() =>
    this.variant() === BannerVariant.Warning || this.variant() === BannerVariant.Danger
      ? ALERT_ROLE
      : STATUS_ROLE,
  );
  protected readonly title = computed(() =>
    readOptionalTranslatable(this.uiElement().options, TitleOption),
  );
  protected readonly message = computed(() =>
    readOptionalTranslatable(this.uiElement().options, MessageOption),
  );
}
