import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ElementChangeEvent } from '../../models';
import { ElementChangeService } from '../element-change-service/element-change-service';

/**
 * Public API used by custom elements to listen to the element change bindings defined in the view model schema.
 */
@Injectable()
export class ElementChangeApi {
  private readonly elementChangeService = inject(ElementChangeService);

  /**
   * Gets the element change events emitted every time an element change binding is evaluated.
   * Consumers are expected to filter the events by the control identifier they are bound to.
   *
   * @returns an observable of the element change events
   */
  changes(): Observable<ElementChangeEvent> {
    return this.elementChangeService.changes();
  }
}
