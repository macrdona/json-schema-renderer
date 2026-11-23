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

/**
 * Content element that displays a highlighted message with a status icon.
 *
 * Selector: `banner`
 *
 * Options:
 * - `title` (required): the translatable title of the banner
 * - `message` (required): the translatable message of the banner
 * - `variant`: one of info, warning, success, or danger. Defaults to info. Warning and danger banners are announced with the alert role,
 *   and the others with the status role.
 *
 * Properties:
 * - `contentSelector` (public, static): the selector used in the UI schema, `banner`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `variant` (protected): a signal of the `variant` option
 * - `glyph` (protected): a signal of the status icon displayed for the variant
 * - `role` (protected): a signal of the ARIA role of the banner (alert or status)
 * - `title` (protected): a signal of the `title` option
 * - `message` (protected): a signal of the `message` option
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractCustomContent}
 */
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
