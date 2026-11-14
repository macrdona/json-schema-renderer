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

@Component({
  selector: 'ui-element-map',
  templateUrl: './ui-element-map.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiLayoutMap, UiControlMap, UiContentMap],
})
export class UiElementMap {
  readonly uiElement = input.required<UiSchema>();

  protected readonly ElementType = ElementType;

  protected readonly layoutElement = computed(() => this.uiElement() as LayoutElement);
  protected readonly controlElement = computed(() => this.uiElement() as ControlElement);
  protected readonly contentElement = computed(() => this.uiElement() as ContentElement);
}
