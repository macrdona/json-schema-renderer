import { inject, Injectable } from '@angular/core';
import { ControlAction, ControlActionBinding, JsonSchemaRendererCoreError } from '../../models';
import { FormService } from '../form-service/form-service';
import { LoggerService } from '../logger-service/logger-service';

const SetValuePayloadMessage = 'Control action setValue requires a payload value.';
const CopyValuePayloadMessage = 'Control action copyValue requires a payload controlId.';
const UnsupportedActionMessage = (action: string): string =>
  `Unsupported control action "${action}".`;
const PrimitiveFormControlWarning = (controlId: string): string =>
  `Unable to setValue on "${controlId}" because it is not a form control.`;
const PrimitiveFormArrayWarning = (controlId: string): string =>
  `Unable to setValue on "${controlId}" because it is not a form array of form controls.`;

@Injectable()
export class ControlActionService {
  private readonly formService = inject(FormService);
  private readonly logger = inject(LoggerService);

  execute(controlId: string, binding: ControlActionBinding, correlationId: string): void {
    switch (binding.action) {
      case ControlAction.ClearValue:
        this.formService.clearValue(controlId);
        return;
      case ControlAction.DisableControl:
        this.formService.disable(controlId);
        return;
      case ControlAction.EnableControl:
        this.formService.enable(controlId);
        return;
      case ControlAction.SetValue:
        this.setValue(controlId, binding.payload?.['value'], correlationId);
        return;
      case ControlAction.CopyValue:
        this.copyValue(controlId, binding.payload?.['controlId'], correlationId);
        return;
      default:
        throw new JsonSchemaRendererCoreError(UnsupportedActionMessage(String(binding.action)));
    }
  }

  private setValue(controlId: string, value: unknown, correlationId: string): void {
    if (value === undefined) {
      throw new JsonSchemaRendererCoreError(SetValuePayloadMessage);
    }

    if (Array.isArray(value)) {
      this.setArrayValue(controlId, value, correlationId);
      return;
    }

    if (!this.isPrimitive(value)) {
      this.logger.warn(PrimitiveFormControlWarning(controlId), correlationId);
      return;
    }

    if (!this.formService.isFormControl(controlId)) {
      this.logger.warn(PrimitiveFormControlWarning(controlId), correlationId);
      return;
    }

    this.formService.updateValue(controlId, value);
  }

  private setArrayValue(controlId: string, values: unknown[], correlationId: string): void {
    if (!values.every((entry) => this.isPrimitive(entry))) {
      this.logger.warn(PrimitiveFormArrayWarning(controlId), correlationId);
      return;
    }

    if (!this.formService.isFormArrayOfControls(controlId)) {
      this.logger.warn(PrimitiveFormArrayWarning(controlId), correlationId);
      return;
    }

    this.formService.clearValue(controlId);
    for (const entry of values) {
      this.formService.addArrayValue(controlId, entry);
    }
  }

  private copyValue(controlId: string, sourceControlId: unknown, correlationId: string): void {
    if (typeof sourceControlId !== 'string' || sourceControlId.length === 0) {
      throw new JsonSchemaRendererCoreError(CopyValuePayloadMessage);
    }

    this.setValue(controlId, this.formService.getValue(sourceControlId), correlationId);
  }

  private isPrimitive(value: unknown): value is boolean | number | string | null {
    return (
      value === null ||
      typeof value === 'boolean' ||
      typeof value === 'number' ||
      typeof value === 'string'
    );
  }
}
