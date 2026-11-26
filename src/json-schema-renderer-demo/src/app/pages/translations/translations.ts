import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  FormSubmitResult,
  FormSubmitStatus,
  JsonSchemaForm,
  LogLevel,
  SystemConfiguration,
} from '@macrdona/json-schema-renderer-core';
import { DataSourceApi, LanguageCode } from '@macrdona/json-schema-renderer-kit';
import { DemoPageTitle, ReadyStateLabel } from '../../constants';
import {
  emptyTranslationsFormData,
  registerTranslationsDataSources,
  translationsFormDefinition,
} from '../../schemas';

const SubmitActionLabel = {
  Submit: 'Submit form',
} as const;

const LanguageLabel = {
  English: 'English',
  Spanish: 'Español',
} as const;

const SubmitResultLabel = {
  None: 'No submission yet.',
  Status: 'Status',
} as const;

@Component({
  selector: 'app-translations',
  imports: [JsonSchemaForm],
  templateUrl: './translations.html',
  styleUrl: './translations.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DataSourceApi],
})
export class TranslationsPage {
  constructor() {
    registerTranslationsDataSources(inject(DataSourceApi));
  }

  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly FormSubmitStatus = FormSubmitStatus;
  protected readonly SubmitActionLabel = SubmitActionLabel;
  protected readonly LanguageLabel = LanguageLabel;
  protected readonly LanguageCode = LanguageCode;
  protected readonly SubmitResultLabel = SubmitResultLabel;
  protected readonly formDefinition = translationsFormDefinition;
  protected readonly formData = emptyTranslationsFormData;
  protected readonly languageCode = signal<LanguageCode>(LanguageCode.English);
  protected readonly systemConfiguration = computed<Partial<SystemConfiguration>>(() => ({
    languageCode: this.languageCode(),
    logLevel: LogLevel.Debug,
    enableFormDataValidation: true,
  }));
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

  protected setLanguage(languageCode: LanguageCode): void {
    if (this.languageCode() === languageCode) {
      return;
    }

    this.languageCode.set(languageCode);
    this.isReady.set(false);
    this.submitResult.set(null);
    this.showForm.set(false);
    setTimeout(() => this.showForm.set(true));
  }
}
