import { inject, Injectable } from '@angular/core';
import { type FormControlStatus } from '@angular/forms';
import { type Observable } from 'rxjs';
import { type CustomValidationError } from '../../models';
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

  getErrors(controlId: string): CustomValidationError[] {
    return this.formService.getErrors(controlId);
  }

  events(controlId: string): Observable<unknown> {
    return this.formService.events(controlId);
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

  markAsDirty(controlId: string): void {
    this.formService.markAsDirty(controlId);
  }

  markAsTouched(controlId: string): void {
    this.formService.markAsTouched(controlId);
  }

  isInvalid(controlId: string): boolean {
    return this.formService.isInvalid(controlId);
  }

  isTouched(controlId: string): boolean {
    return this.formService.isTouched(controlId);
  }

  isDirty(controlId: string): boolean {
    return this.formService.isDirty(controlId);
  }

  isDisabled(controlId: string): boolean {
    return this.formService.isDisabled(controlId);
  }

  getStatus(controlId: string): FormControlStatus {
    return this.formService.getStatus(controlId);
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
}
