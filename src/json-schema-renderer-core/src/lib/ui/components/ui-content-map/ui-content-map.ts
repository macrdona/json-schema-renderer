import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ContentElement } from '../../../domain/models';
import { ElementRegistryService } from '../../services/element-registry-service/element-registry-service';

/**
 * Renders a content element with the custom content component registered for its selector.
 * A {@link JsonSchemaRendererCoreError} is thrown when no component is registered for the selector.
 *
 * Inputs:
 * - `uiElement` (required): the content element of the UI schema to render
 *
 * Properties:
 * - `componentType` (protected): a signal of the custom content component registered for the element selector
 * - `componentInputs` (protected): a signal of the inputs passed to the custom content component
 */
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
