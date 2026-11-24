import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LayoutElement } from '../../../domain/models';
import { ElementRegistryService } from '../../services/element-registry-service/element-registry-service';

/**
 * Renders a layout element with the custom layout component registered for its selector.
 * A {@link JsonSchemaRendererCoreError} is thrown when no component is registered for the selector.
 *
 * Inputs:
 * - `uiElement` (required): the layout element of the UI schema to render
 *
 * Properties:
 * - `componentType` (protected): a signal of the custom layout component registered for the element selector
 * - `componentInputs` (protected): a signal of the inputs passed to the custom layout component
 */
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
