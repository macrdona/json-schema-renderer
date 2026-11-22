import { inject, Injectable } from '@angular/core';
import { LogLevel } from '../../constants';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';

@Injectable()
export class SystemConfigurationApi {
  private readonly systemConfigurationService = inject(SystemConfigurationService);

  getLanguageCode(): string {
    return this.systemConfigurationService.getLanguageCode();
  }

  getLogLevel(): LogLevel {
    return this.systemConfigurationService.getLogLevel();
  }
}
