import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import {
  CustomValidationError,
  ExternalValidationErrors,
  FormSubmitResult,
  FormSubmitStatus,
  JsonSchemaForm,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { DataSourceApi } from '@macrdona/json-schema-renderer-kit';
import { DemoPageTitle, ReadyStateLabel } from '../../constants';
import {
  emptyValidationFormData,
  formValidationDefinition,
  registerFormValidationDataSources,
  validValidationFormData,
} from '../../schemas';
import { demoValidationSystemConfiguration } from '../../schemas/system-configuration';

const SubmitActionLabel = {
  Submit: 'Submit form',
  LoadValid: 'Load valid values',
  LoadEmpty: 'Load empty values',
  ApplyExternalErrors: 'Apply external errors',
  ClearExternalErrors: 'Clear external errors',
} as const;

const SubmitResultLabel = {
  None: 'No submission yet.',
  Status: 'Status',
} as const;

const ExternalErrorType = {
  Server: 'server',
} as const;

const ExternalErrorMessage = {
  Username: 'Username is already taken.',
  Email: 'Email domain is not accepted.',
} as const;

const externalValidationErrors: ExternalValidationErrors = {
  errors: [
    {
      controlId: 'username',
      error: new CustomValidationError(ExternalErrorType.Server, {
        type: TranslatableType.TranslationKey,
        translation: ExternalErrorMessage.Username,
      }),
    },
    {
      controlId: 'email',
      error: new CustomValidationError(ExternalErrorType.Server, {
        type: TranslatableType.TranslationKey,
        translation: ExternalErrorMessage.Email,
      }),
    },
  ],
};

@Component({
  selector: 'app-form-validation',
  imports: [JsonSchemaForm, JsonPipe],
  templateUrl: './form-validation.html',
  styleUrl: './form-validation.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DataSourceApi],
})
export class FormValidationPage {
  constructor() {
    registerFormValidationDataSources(inject(DataSourceApi));
  }

  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly FormSubmitStatus = FormSubmitStatus;
  protected readonly SubmitActionLabel = SubmitActionLabel;
  protected readonly SubmitResultLabel = SubmitResultLabel;
  protected readonly formDefinition = formValidationDefinition;
  protected readonly systemConfiguration = demoValidationSystemConfiguration;
  protected readonly formData = signal<Record<string, unknown>>(emptyValidationFormData);
  protected readonly externalErrors = signal<ExternalValidationErrors | null>(null);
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

  protected applyExternalErrors(): void {
    this.externalErrors.set(externalValidationErrors);
    setTimeout(() => {
      const form = this.form();
      if (form === undefined) {
        return;
      }

      this.submitResult.set(form.submit());
    });
  }

  protected clearExternalErrors(): void {
    this.reloadForm(this.formData());
  }

  private reloadForm(data: Record<string, unknown>): void {
    this.isReady.set(false);
    this.submitResult.set(null);
    this.externalErrors.set(null);
    this.formData.set(data);
    this.showForm.set(false);
    setTimeout(() => this.showForm.set(true));
  }
}
