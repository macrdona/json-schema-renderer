import { inject, Injectable } from '@angular/core';
import { LoggerService } from '../logger-service/logger-service';

/**
 * Public API used by consumers and custom elements to log messages through the library logger. Messages are prefixed with the
 * library signature and only written when their level is within the configured log level.
 */
@Injectable()
export class LoggerApi {
  private readonly loggerService = inject(LoggerService);

  /**
   * Logs an error message. Error messages are always written.
   *
   * @param message - the message to log
   * @param correlationId - an optional identifier used to correlate related log messages
   * @throws {JsonSchemaRendererCoreError} when the system configuration has not been initialized
   */
  error(message: string, correlationId?: string): void {
    this.loggerService.error(message, correlationId);
  }

  /**
   * Logs a warning message when the configured log level is warn or higher.
   *
   * @param message - the message to log
   * @param correlationId - an optional identifier used to correlate related log messages
   * @throws {JsonSchemaRendererCoreError} when the system configuration has not been initialized
   */
  warn(message: string, correlationId?: string): void {
    this.loggerService.warn(message, correlationId);
  }

  /**
   * Logs a debug message when the configured log level is debug or higher.
   *
   * @param message - the message to log
   * @param correlationId - an optional identifier used to correlate related log messages
   * @throws {JsonSchemaRendererCoreError} when the system configuration has not been initialized
   */
  debug(message: string, correlationId?: string): void {
    this.loggerService.debug(message, correlationId);
  }

  /**
   * Logs a trace message when the configured log level is trace.
   *
   * @param message - the message to log
   * @param correlationId - an optional identifier used to correlate related log messages
   * @throws {JsonSchemaRendererCoreError} when the system configuration has not been initialized
   */
  trace(message: string, correlationId?: string): void {
    this.loggerService.trace(message, correlationId);
  }
}
