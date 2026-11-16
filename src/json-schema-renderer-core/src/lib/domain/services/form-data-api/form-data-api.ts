import { inject, Injectable } from '@angular/core';
import { FormGroup, type FormControlStatus, type ValidationErrors } from '@angular/forms';
import { type Observable } from 'rxjs';
import { type CustomValidationError, type ExternalValidationError } from '../../models';
import { FormService } from '../form-service/form-service';

@Injectable()
export class FormDataApi {
  private readonly formService = inject(FormService);

  hasControl(controlId: string): boolean {
    return this.formService.hasControl(controlId);
  }

  isFormControl(controlId: string): boolean {
    return this.formService.isFormControl(controlId);
  }

  isFormArrayOfControls(controlId: string): boolean {
    return this.formService.isFormArrayOfControls(controlId);
  }

  getValue(controlId: string): unknown {
    return this.formService.getValue(controlId);
  }

  getError(controlId: string): ValidationErrors | null {
    return this.formService.getError(controlId);
  }

  getErrors(controlId: string): CustomValidationError[] {
    return this.formService.getErrors(controlId);
  }

  valueChanges(controlId: string): Observable<unknown> {
    return this.formService.valueChanges(controlId);
  }

  statusChanges(controlId: string): Observable<FormControlStatus> {
    return this.formService.statusChanges(controlId);
  }

  updateValue(controlId: string, value: unknown): void {
    this.formService.updateValue(controlId, value);
  }

  clearValue(controlId: string): void {
    this.formService.clearValue(controlId);
  }

  disable(controlId: string): void {
    this.formService.disable(controlId);
  }

  enable(controlId: string): void {
    this.formService.enable(controlId);
  }

  updateArrayValue(controlId: string, index: number, value: unknown): void {
    this.formService.updateArrayValue(controlId, index, value);
  }

  addArrayValue(controlId: string, value: unknown): void {
    this.formService.addArrayValue(controlId, value);
  }

  removeArrayValue(controlId: string, index: number): void {
    this.formService.removeArrayValue(controlId, index);
  }

  getForm(): FormGroup {
    return this.formService.getForm();
  }

  applyExternalErrors(errors: readonly ExternalValidationError[]): void {
    this.formService.applyExternalErrors(errors);
  }
}
