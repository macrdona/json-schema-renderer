import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, Type } from '@angular/core';
import { ControlElement, RenderType } from '../../../domain/models';
import { SystemConfigurationService } from '../../../domain/services';
import { ElementRegistryService } from '../../services/element-registry-service/element-registry-service';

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
