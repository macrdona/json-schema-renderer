import { inject, Injectable } from '@angular/core';
import { LogLevel } from '../../constants';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';

/**
 * Public API used by consumers and custom elements to read the system configuration of the current form or view.
 */
@Injectable()
export class SystemConfigurationApi {
  readonly #systemConfigurationService = inject(SystemConfigurationService);

  /**
   * Gets the unique identifier of the current form or view instance.
   *
   * @returns the instance identifier
   */
  getInstanceId(): string {
    return this.#systemConfigurationService.getInstanceId();
  }

  /**
   * Gets the language code used to resolve translations (e.g. "en" or "en-US").
   *
   * @returns the configured language code
   * @throws {JsonSchemaRendererCoreError} when the system configuration has not been initialized
   */
  getLanguageCode(): string {
    return this.#systemConfigurationService.getLanguageCode();
  }

  /**
   * Gets the log level that determines which messages are written by the logger.
   *
   * @returns the configured log level
   * @throws {JsonSchemaRendererCoreError} when the system configuration has not been initialized
   */
  getLogLevel(): LogLevel {
    return this.#systemConfigurationService.getLogLevel();
  }
}
