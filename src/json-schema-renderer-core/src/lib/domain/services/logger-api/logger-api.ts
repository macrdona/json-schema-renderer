import { inject, Injectable } from '@angular/core';
import { LoggerService } from '../logger-service/logger-service';

@Injectable()
export class LoggerApi {
  private readonly loggerService = inject(LoggerService);

  error(message: string, correlationId?: string): void {
    this.loggerService.error(message, correlationId);
  }

  warn(message: string, correlationId?: string): void {
    this.loggerService.warn(message, correlationId);
  }

  debug(message: string, correlationId?: string): void {
    this.loggerService.debug(message, correlationId);
  }

  trace(message: string, correlationId?: string): void {
    this.loggerService.trace(message, correlationId);
  }
}
