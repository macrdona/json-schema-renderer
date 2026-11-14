import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LayoutElement } from '../../../domain/models';
import { ElementRegistryService } from '../../services/element-registry-service/element-registry-service';

@Component({
  selector: 'ui-layout-map',
  templateUrl: './ui-layout-map.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet],
})
export class UiLayoutMap {
  readonly uiElement = input.required<LayoutElement>();

  private readonly elementRegistry = inject(ElementRegistryService);

  protected readonly componentType = computed(() =>
    this.elementRegistry.getLayout(this.uiElement().layoutSelector),
  );

  protected readonly componentInputs = computed(() => ({
    uiElement: this.uiElement(),
  }));
}
