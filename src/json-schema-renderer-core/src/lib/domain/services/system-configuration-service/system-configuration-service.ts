import { Injectable } from '@angular/core';
import { LogLevel } from '../../constants';
import { JsonSchemaRendererCoreError, RenderType, SystemConfiguration } from '../../models';

const LANGUAGE_CODE_PATTERN = /^[a-z]{2,3}(-[A-Z][a-z]{3})?(-([A-Z]{2}|[0-9]{3}))?$/;
const DEFAULT_LOG_LEVEL = LogLevel.Warn;
const DEFAULT_ENABLE_FORM_DATA_VALIDATION = false;
const DEFAULT_ENABLE_FORM_DATA_CLEANUP = true;
const LOG_LEVEL_VALUES = new Set<string>(Object.values(LogLevel));
const UninitializedMessage = 'System configuration has not been initialized.';
const AlreadyInitializedMessage = 'System configuration has already been initialized.';
const InvalidFormDataValidationMessage = 'Invalid enableFormDataValidation value.';
const InvalidFormDataCleanupMessage = 'Invalid enableFormDataCleanup value.';
const InvalidLanguageCodeMessage = (languageCode: string): string =>
  `Invalid languageCode "${languageCode}".`;
const InvalidLogLevelMessage = (logLevel: string): string => `Invalid logLevel "${logLevel}".`;

/**
 * This is a per-instance service that holds the system configuration of a form or view, and the unique instance identifier
 * used to scope shared caches (e.g. the cached schemas) to a single form or view.
 */
@Injectable()
export class SystemConfigurationService {
  private readonly instanceId = crypto.randomUUID();
  private configuration: SystemConfiguration | null = null;
  private renderType: RenderType | null = null;

  /**
   * Applies defaults to the optional configuration values, validates the configuration, and stores it with the render type.
   * Defaults: `logLevel` is warn, `enableFormDataValidation` is false, and `enableFormDataCleanup` is true.
   *
   * @param configuration - the system configuration as provided by the consumer
   * @param renderType - whether the configuration belongs to a form or a view
   * @throws {JsonSchemaRendererCoreError} when the system configuration has already been initialized, or the language code, log level,
   * `enableFormDataValidation`, or `enableFormDataCleanup` values are invalid
   */
  initialize(configuration: Partial<SystemConfiguration>, renderType: RenderType): void {
    if (this.configuration !== null) {
      throw new JsonSchemaRendererCoreError(AlreadyInitializedMessage);
    }

    const resolved = this.applyDefaults(configuration);
    this.validate(resolved);
    this.configuration = resolved;
    this.renderType = renderType;
  }

  /**
   * Gets the unique identifier of the form or view instance, generated when the service is created.
   *
   * @returns the instance identifier
   */
  getInstanceId(): string {
    return this.instanceId;
  }

  /**
   * Gets the log level that determines which messages are written by the logger.
   *
   * @returns the configured log level
   * @throws {JsonSchemaRendererCoreError} when the system configuration has not been initialized
   */
  getLogLevel(): LogLevel {
    return this.requireConfiguration().logLevel;
  }

  /**
   * Gets the language code used to resolve translations.
   *
   * @returns the configured language code
   * @throws {JsonSchemaRendererCoreError} when the system configuration has not been initialized
   */
  getLanguageCode(): string {
    return this.requireConfiguration().languageCode;
  }

  /**
   * Gets whether validators are attached to the form controls.
   *
   * @returns whether form data validation is enabled
   * @throws {JsonSchemaRendererCoreError} when the system configuration has not been initialized
   */
  getEnableFormDataValidation(): boolean {
    return this.requireConfiguration().enableFormDataValidation;
  }

  /**
   * Gets whether empty values are removed from the form data on submit.
   *
   * @returns whether form data cleanup is enabled
   * @throws {JsonSchemaRendererCoreError} when the system configuration has not been initialized
   */
  getEnableFormDataCleanup(): boolean {
    return this.requireConfiguration().enableFormDataCleanup;
  }

  /**
   * Gets whether the instance renders a form or a view.
   *
   * @returns the render type
   * @throws {JsonSchemaRendererCoreError} when the system configuration has not been initialized
   */
  getRenderType(): RenderType {
    if (this.renderType === null) {
      throw new JsonSchemaRendererCoreError(UninitializedMessage);
    }

    return this.renderType;
  }

  private applyDefaults(configuration: Partial<SystemConfiguration>): SystemConfiguration {
    return {
      logLevel: this.resolveOptional(configuration.logLevel, DEFAULT_LOG_LEVEL),
      languageCode: configuration.languageCode as string,
      enableFormDataValidation: this.resolveOptional(
        configuration.enableFormDataValidation,
        DEFAULT_ENABLE_FORM_DATA_VALIDATION,
      ),
      enableFormDataCleanup: this.resolveOptional(
        configuration.enableFormDataCleanup,
        DEFAULT_ENABLE_FORM_DATA_CLEANUP,
      ),
    };
  }

  private resolveOptional<T>(value: T | null | undefined, fallback: T): T {
    return value === null || value === undefined ? fallback : value;
  }

  private validate(configuration: SystemConfiguration): void {
    if (
      typeof configuration.languageCode !== 'string' ||
      configuration.languageCode.length === 0 ||
      !LANGUAGE_CODE_PATTERN.test(configuration.languageCode)
    ) {
      throw new JsonSchemaRendererCoreError(
        InvalidLanguageCodeMessage(String(configuration.languageCode)),
      );
    }

    if (!LOG_LEVEL_VALUES.has(configuration.logLevel)) {
      throw new JsonSchemaRendererCoreError(InvalidLogLevelMessage(String(configuration.logLevel)));
    }

    if (typeof configuration.enableFormDataValidation !== 'boolean') {
      throw new JsonSchemaRendererCoreError(InvalidFormDataValidationMessage);
    }

    if (typeof configuration.enableFormDataCleanup !== 'boolean') {
      throw new JsonSchemaRendererCoreError(InvalidFormDataCleanupMessage);
    }
  }

  private requireConfiguration(): SystemConfiguration {
    if (this.configuration === null) {
      throw new JsonSchemaRendererCoreError(UninitializedMessage);
    }

    return this.configuration;
  }
}
