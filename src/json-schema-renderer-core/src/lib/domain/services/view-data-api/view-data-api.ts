import { inject, Injectable } from '@angular/core';
import { ViewDataService } from '../view-data-service/view-data-service';

@Injectable()
export class ViewDataApi {
  private readonly viewDataService = inject(ViewDataService);

  hasProperty(propertyId: string): boolean {
    return this.viewDataService.hasProperty(propertyId);
  }

  getValue(propertyId: string): unknown {
    return this.viewDataService.getValue(propertyId);
  }
}
