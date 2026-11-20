import { computed, Directive, signal } from '@angular/core';
import { AbstractKitFormControl } from './abstract-kit-form-control';
import { ControlBlurred, ControlFocused } from './kit-form-control-options';

@Directive()
export abstract class AbstractKitSimpleFormControl extends AbstractKitFormControl {
  private readonly isBlurred = signal(ControlBlurred);

  protected readonly isInvalid = computed(() => {
    this.controlSynced();
    return (
      this.isBlurred() &&
      this.formDataApi.isTouched(this.controlId()) &&
      this.controlErrors().length > 0
    );
  });

  protected readonly describedBy = computed(() => this.buildDescribedBy(this.isInvalid()));

  protected onFocus(): void {
    this.markControlUntouched(this.controlId());
    this.isBlurred.set(ControlFocused);
  }

  protected onBlur(): void {
    this.isBlurred.set(ControlBlurred);
    this.markControlTouched(this.controlId());
  }
}
