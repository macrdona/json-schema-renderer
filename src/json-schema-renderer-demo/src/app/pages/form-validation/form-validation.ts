import { JsonPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  CustomValidationError,
  ExternalValidationErrors,
  FormSubmitResult,
  FormSubmitStatus,
  JsonSchemaForm,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { DataSourceApi, LanguageCode } from '@macrdona/json-schema-renderer-kit';
import {
  DemoDataMode,
  DemoPageTitle,
  ReadyStateKind,
  ReadyStateLabel,
  type DemoDataModeValue,
} from '../../constants';
import {
  emptyValidationFormData,
  formValidationDefinition,
  invalidValidationFormData,
  registerFormValidationDataSources,
  validValidationFormData,
} from '../../schemas';
import { createDemoHostState, recreateHost } from '../../shared/demo-host';
import { DemoToolbar } from '../../shared/demo-toolbar/demo-toolbar';

const SubmitActionLabel = {
  Submit: 'Submit form',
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
  imports: [JsonSchemaForm, JsonPipe, DemoToolbar],
  templateUrl: './form-validation.html',
  styleUrl: './form-validation.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DataSourceApi],
})
export class FormValidationPage {
  constructor() {
    registerFormValidationDataSources(inject(DataSourceApi));
  }

  readonly #host = createDemoHostState({ enableFormDataValidation: true });
  private readonly form = viewChild(JsonSchemaForm);

  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateKind = ReadyStateKind;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly FormSubmitStatus = FormSubmitStatus;
  protected readonly SubmitActionLabel = SubmitActionLabel;
  protected readonly SubmitResultLabel = SubmitResultLabel;
  protected readonly testIdPrefix = 'form-validation';
  protected readonly formDefinition = formValidationDefinition;
  protected readonly dataMode = this.#host.dataMode;
  protected readonly languageCode = this.#host.languageCode;
  protected readonly isReady = this.#host.isReady;
  protected readonly showHost = this.#host.showHost;
  protected readonly systemConfiguration = this.#host.systemConfiguration;
  protected readonly onFormReady = this.#host.onReady;
  protected readonly externalErrors = signal<ExternalValidationErrors | null>(null);
  protected readonly submitResult = signal<FormSubmitResult | null>(null);
  protected readonly formData = computed(() => {
    if (this.dataMode() === DemoDataMode.Filled) {
      return validValidationFormData;
    }

    if (this.dataMode() === DemoDataMode.Invalid) {
      return invalidValidationFormData;
    }

    return emptyValidationFormData;
  });

  protected setDataMode(mode: DemoDataModeValue): void {
    this.submitResult.set(null);
    this.externalErrors.set(null);
    this.#host.setDataMode(mode);
  }

  protected setLanguage(languageCode: LanguageCode): void {
    this.submitResult.set(null);
    this.externalErrors.set(null);
    this.#host.setLanguage(languageCode);
  }

  protected onSubmit(): void {
    const form = this.form();
    if (form === undefined) {
      return;
    }

    this.submitResult.set(form.submit());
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
    this.externalErrors.set(null);
    this.submitResult.set(null);
    recreateHost(this.isReady, this.showHost);
  }
}
