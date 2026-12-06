import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export const StatusKind = {
  Info: 'info',
  Warning: 'warning',
  Success: 'success',
  Error: 'error',
} as const;

export type StatusKind = (typeof StatusKind)[keyof typeof StatusKind];

/**
 * Inline status icon drawn on a 20 x 20 grid in `currentColor` (design-system StatusIcon).
 * Always decorative: callers must render a text message next to it.
 *
 * Inputs:
 * - `kind` (required): the status the icon represents
 *
 * Properties:
 * - `StatusKind` (protected): the status kind constants, used by the template
 */
@Component({
  selector: 'jsr-status-glyph',
  templateUrl: './status-glyph.html',
  styleUrl: './status-glyph.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusGlyph {
  /** The status the icon represents. */
  readonly kind = input.required<StatusKind>();

  protected readonly StatusKind = StatusKind;
}
