import { inject, Injectable } from '@angular/core';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';

@Injectable()
export class SystemConfigurationApi {
  private readonly systemConfigurationService = inject(SystemConfigurationService);

  getLanguageCode(): string {
    return this.systemConfigurationService.getLanguageCode();
  }
}
