import { inject, Injectable } from '@angular/core';
import { ViewDataService } from '../view-data-service/view-data-service';

/**
 * Public API used by consumers and custom view controls to read the data displayed in the current view.
 */
@Injectable()
export class ViewDataApi {
  private readonly viewDataService = inject(ViewDataService);

  /**
   * Checks whether the view data contains a value for the property, including null values.
   *
   * @param propertyId - the property identifier, without array index segments
   * @returns whether the view data contains the property
   * @throws {InvalidPropertyIdError} when the property identifier is not a valid property identifier
   */
  hasProperty(propertyId: string): boolean {
    return this.viewDataService.hasProperty(propertyId);
  }

  /**
   * Gets a copy of the value of a property in the view data. Modifying the returned value does not affect the view data.
   *
   * @param propertyId - the property identifier, without array index segments
   * @returns a copy of the property value, or undefined if the view data does not contain the property
   * @throws {InvalidPropertyIdError} when the property identifier is not a valid property identifier
   */
  getValue(propertyId: string): unknown {
    return this.viewDataService.getValue(propertyId);
  }
}
