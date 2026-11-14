import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ContentElement } from '../../../domain/models';
import { ElementRegistryService } from '../../services/element-registry-service/element-registry-service';

@Component({
  selector: 'ui-content-map',
  templateUrl: './ui-content-map.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet],
})
export class UiContentMap {
  readonly uiElement = input.required<ContentElement>();

  private readonly elementRegistry = inject(ElementRegistryService);

  protected readonly componentType = computed(() =>
    this.elementRegistry.getContent(this.uiElement().contentSelector),
  );

  protected readonly componentInputs = computed(() => ({
    uiElement: this.uiElement(),
  }));
}
