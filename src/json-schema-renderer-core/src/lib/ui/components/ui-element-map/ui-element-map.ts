import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ContentElement,
  ControlElement,
  ElementType,
  LayoutElement,
  UiSchema,
} from '../../../domain/models';
import { UiContentMap } from '../ui-content-map/ui-content-map';
import { UiControlMap } from '../ui-control-map/ui-control-map';
import { UiLayoutMap } from '../ui-layout-map/ui-layout-map';

/**
 * Renders a UI schema element by delegating to the layout, control, or content map based on its element type.
 * Custom layouts are expected to use this component to render each of their child elements.
 *
 * Inputs:
 * - `uiElement` (required): the UI schema element to render
 *
 * Properties:
 * - `layoutElement` (protected): a signal of the UI element as a layout element
 * - `controlElement` (protected): a signal of the UI element as a control element
 * - `contentElement` (protected): a signal of the UI element as a content element
 *
 * @example
 * @for (element of uiElement().elements; track $index) {
 *   <ui-element-map [uiElement]="element" />
 * }
 */
@Component({
  selector: 'ui-element-map',
  templateUrl: './ui-element-map.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiLayoutMap, UiControlMap, UiContentMap],
})
export class UiElementMap {
  /** The UI schema element to render. */
  readonly uiElement = input.required<UiSchema>();

  protected readonly ElementType = ElementType;

  protected readonly layoutElement = computed(() => this.uiElement() as LayoutElement);
  protected readonly controlElement = computed(() => this.uiElement() as ControlElement);
  protected readonly contentElement = computed(() => this.uiElement() as ContentElement);
}
