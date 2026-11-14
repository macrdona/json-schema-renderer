import { Injectable } from '@angular/core';
import { LogLevel } from '../../constants';
import { JsonSchemaRendererError, RenderType, SystemConfiguration } from '../../models';

const LANGUAGE_CODE_PATTERN = /^[a-z]{2,3}(-[A-Z][a-z]{3})?(-([A-Z]{2}|[0-9]{3}))?$/;
const DEFAULT_LOG_LEVEL = LogLevel.Warn;
const DEFAULT_ENABLE_FORM_DATA_VALIDATION = false;
const DEFAULT_ENABLE_FORM_DATA_CLEANUP = true;
const LOG_LEVEL_VALUES = new Set<string>(Object.values(LogLevel));

@Injectable()
export class SystemConfigurationService {
  private readonly instanceId = crypto.randomUUID();
  private configuration: SystemConfiguration | null = null;
  private renderType: RenderType | null = null;

  initialize(configuration: Partial<SystemConfiguration>, renderType: RenderType): void {
    const resolved = this.applyDefaults(configuration);
    this.validate(resolved);
    this.configuration = resolved;
    this.renderType = renderType;
  }

  getInstanceId(): string {
    return this.instanceId;
  }

  getLogLevel(): LogLevel {
    return this.requireConfiguration().logLevel;
  }

  getLanguageCode(): string {
    return this.requireConfiguration().languageCode;
  }

  getEnableFormDataValidation(): boolean {
    return this.requireConfiguration().enableFormDataValidation;
  }

  getEnableFormDataCleanup(): boolean {
    return this.requireConfiguration().enableFormDataCleanup;
  }

  getRenderType(): RenderType {
    if (this.renderType === null) {
      throw new JsonSchemaRendererError('System configuration has not been initialized.');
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
      throw new JsonSchemaRendererError(
        `Invalid languageCode "${String(configuration.languageCode)}".`,
      );
    }

    if (!LOG_LEVEL_VALUES.has(configuration.logLevel)) {
      throw new JsonSchemaRendererError(`Invalid logLevel "${String(configuration.logLevel)}".`);
    }

    if (typeof configuration.enableFormDataValidation !== 'boolean') {
      throw new JsonSchemaRendererError('Invalid enableFormDataValidation value.');
    }

    if (typeof configuration.enableFormDataCleanup !== 'boolean') {
      throw new JsonSchemaRendererError('Invalid enableFormDataCleanup value.');
    }
  }

  private requireConfiguration(): SystemConfiguration {
    if (this.configuration === null) {
      throw new JsonSchemaRendererError('System configuration has not been initialized.');
    }

    return this.configuration;
  }
}
