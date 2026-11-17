import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import {
  FormSubmitResult,
  FormSubmitStatus,
  JsonSchemaForm,
} from '@macrdona/json-schema-renderer-core';
import { DemoPageTitle, ReadyStateLabel } from '../../constants';
import {
  emptyValidationFormData,
  formValidationDefinition,
  validValidationFormData,
} from '../../schemas';
import { demoValidationSystemConfiguration } from '../../schemas/system-configuration';

const SubmitActionLabel = {
  Submit: 'Submit form',
  LoadValid: 'Load valid values',
  LoadEmpty: 'Load empty values',
} as const;

const SubmitResultLabel = {
  None: 'No submission yet.',
  Status: 'Status',
} as const;

@Component({
  selector: 'app-form-validation',
  imports: [JsonSchemaForm, JsonPipe],
  templateUrl: './form-validation.html',
  styleUrl: './form-validation.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormValidationPage {
  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly FormSubmitStatus = FormSubmitStatus;
  protected readonly SubmitActionLabel = SubmitActionLabel;
  protected readonly SubmitResultLabel = SubmitResultLabel;
  protected readonly formDefinition = formValidationDefinition;
  protected readonly systemConfiguration = demoValidationSystemConfiguration;
  protected readonly formData = signal<Record<string, unknown>>(emptyValidationFormData);
  protected readonly showForm = signal(true);
  protected readonly isReady = signal(false);
  protected readonly submitResult = signal<FormSubmitResult | null>(null);

  private readonly form = viewChild(JsonSchemaForm);

  protected onFormReady(): void {
    this.isReady.set(true);
  }

  protected onSubmit(): void {
    const form = this.form();
    if (form === undefined) {
      return;
    }

    this.submitResult.set(form.submit());
  }

  protected loadValidValues(): void {
    this.reloadForm(validValidationFormData);
  }

  protected loadEmptyValues(): void {
    this.reloadForm(emptyValidationFormData);
  }

  private reloadForm(data: Record<string, unknown>): void {
    this.isReady.set(false);
    this.submitResult.set(null);
    this.formData.set(data);
    this.showForm.set(false);
    setTimeout(() => this.showForm.set(true));
  }
}
