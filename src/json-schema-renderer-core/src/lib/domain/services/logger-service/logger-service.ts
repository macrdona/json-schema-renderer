import { inject, Injectable } from '@angular/core';
import { LogLevel } from '../../constants';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';

const LIBRARY_LOG_PREFIX = '[json-schema-renderer]';

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  [LogLevel.Error]: 0,
  [LogLevel.Warn]: 1,
  [LogLevel.Debug]: 2,
  [LogLevel.Trace]: 3,
};

@Injectable()
export class LoggerService {
  private readonly systemConfigurationService = inject(SystemConfigurationService);

  error(message: string, correlationId?: string): void {
    this.log(LogLevel.Error, message, correlationId);
  }

  warn(message: string, correlationId?: string): void {
    this.log(LogLevel.Warn, message, correlationId);
  }

  debug(message: string, correlationId?: string): void {
    this.log(LogLevel.Debug, message, correlationId);
  }

  trace(message: string, correlationId?: string): void {
    this.log(LogLevel.Trace, message, correlationId);
  }

  private log(level: LogLevel, message: string, correlationId?: string): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const formattedMessage =
      correlationId === undefined
        ? `${LIBRARY_LOG_PREFIX} ${message}`
        : `${LIBRARY_LOG_PREFIX} [${correlationId}] ${message}`;

    switch (level) {
      case LogLevel.Error:
        console.error(formattedMessage);
        break;
      case LogLevel.Warn:
        console.warn(formattedMessage);
        break;
      case LogLevel.Debug:
        console.info(formattedMessage);
        break;
      case LogLevel.Trace:
        console.debug(formattedMessage);
        break;
    }
  }

  private shouldLog(level: LogLevel): boolean {
    const configuredLevel = this.systemConfigurationService.getLogLevel();
    return LOG_LEVEL_PRIORITY[level] <= LOG_LEVEL_PRIORITY[configuredLevel];
  }
}
