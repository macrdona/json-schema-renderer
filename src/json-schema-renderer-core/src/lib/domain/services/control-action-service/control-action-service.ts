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

/**
 * This is a per-instance service that executes the control actions of view model bindings (clear, disable, enable, set, and copy values)
 * on the form controls.
 */
@Injectable()
export class ControlActionService {
  private readonly formService = inject(FormService);
  private readonly logger = inject(LoggerService);

  /**
   * Executes the control action of a binding on a form control. The setValue and copyValue actions only support primitive values for
   * form controls and arrays of primitive values for form arrays of controls; unsupported values are omitted and logged as warnings.
   *
   * @param controlId - the identifier of the control the action is executed on
   * @param binding - the control action binding to execute
   * @param correlationId - the identifier used to correlate the log messages of the binding execution
   * @throws {JsonSchemaRendererCoreError} when the action is not supported, a setValue action has no payload value, a copyValue action
   * has no payload control identifier, or the form has not been initialized
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array of the expected kind
   * @throws {JsonSchemaParserError} when a value cannot be parsed against the property schema
   */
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
