import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, Type } from '@angular/core';
import { ControlElement, RenderType } from '../../../domain/models';
import { SystemConfigurationService } from '../../../domain/services';
import { ElementRegistryService } from '../../services/element-registry-service/element-registry-service';

/**
 * Renders a control element with the custom control component registered for its selector. A form control is rendered in a form, and a view control is rendered in a view.
 * A {@link JsonSchemaRendererCoreError} is thrown when no component is registered for the selector.
 *
 * Inputs:
 * - `uiElement` (required): the control element of the UI schema to render
 *
 * Properties:
 * - `componentType` (protected): a signal of the custom control component registered for the element selector
 * - `componentInputs` (protected): a signal of the inputs passed to the custom control component
 */
@Component({
  selector: 'ui-control-map',
  templateUrl: './ui-control-map.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet],
})
export class UiControlMap {
  readonly uiElement = input.required<ControlElement>();

  private readonly elementRegistry = inject(ElementRegistryService);
  private readonly systemConfigurationService = inject(SystemConfigurationService);

  protected readonly componentType = computed((): Type<unknown> => {
    const selector = this.uiElement().controlSelector;
    if (this.systemConfigurationService.getRenderType() === RenderType.Form) {
      return this.elementRegistry.getFormControl(selector);
    }

    return this.elementRegistry.getViewControl(selector);
  });

  protected readonly componentInputs = computed(() => ({
    uiElement: this.uiElement(),
  }));
}
