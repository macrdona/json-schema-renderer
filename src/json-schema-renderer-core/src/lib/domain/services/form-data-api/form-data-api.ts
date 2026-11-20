import { inject, Injectable } from '@angular/core';
import {
  FormSubmittedEvent,
  PristineChangeEvent,
  StatusChangeEvent,
  TouchedChangeEvent,
  ValueChangeEvent,
  type FormControlStatus,
} from '@angular/forms';
import { filter, map, merge, type Observable } from 'rxjs';
import { FormControlEventType } from '../../constants';
import { type CustomValidationError, type FormControlEvent } from '../../models';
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

  events(controlId: string): Observable<FormControlEvent> {
    return merge(this.formService.events(controlId), this.formService.formSubmittedEvents()).pipe(
      map((event) => this.toFormControlEvent(event)),
      filter((event): event is FormControlEvent => event !== null),
    );
  }

  updateValue(controlId: string, value: unknown): void {
    this.formService.updateValue(controlId, value);
  }

  clearValue(controlId: string): void {
    this.formService.clearValue(controlId);
  }

  disable(controlId: string, onlySelf = false): void {
    this.formService.disable(controlId, onlySelf);
  }

  enable(controlId: string, onlySelf = false): void {
    this.formService.enable(controlId, onlySelf);
  }

  markAsDirty(controlId: string, onlySelf = false): void {
    this.formService.markAsDirty(controlId, onlySelf);
  }

  markAsPristine(controlId: string, onlySelf = false): void {
    this.formService.markAsPristine(controlId, onlySelf);
  }

  markAsTouched(controlId: string, onlySelf = false): void {
    this.formService.markAsTouched(controlId, onlySelf);
  }

  markAsUntouched(controlId: string, onlySelf = false): void {
    this.formService.markAsUntouched(controlId, onlySelf);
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

  private toFormControlEvent(event: unknown): FormControlEvent | null {
    if (event instanceof ValueChangeEvent) {
      return { type: FormControlEventType.ValueChange, value: event.value };
    }

    if (event instanceof StatusChangeEvent) {
      return { type: FormControlEventType.StatusChange, status: event.status };
    }

    if (event instanceof TouchedChangeEvent) {
      return { type: FormControlEventType.TouchedChange, touched: event.touched };
    }

    if (event instanceof PristineChangeEvent) {
      return { type: FormControlEventType.PristineChange, pristine: event.pristine };
    }

    if (event instanceof FormSubmittedEvent) {
      return { type: FormControlEventType.FormSubmit };
    }

    return null;
  }
}
