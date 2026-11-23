import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { ElementChangeEvent } from '../../models';

/**
 * This is a per-instance service that broadcasts the element change events produced by the view model bindings.
 */
@Injectable()
export class ElementChangeService {
  private readonly changesSubject = new Subject<ElementChangeEvent>();

  /**
   * Emits an element change event to every subscriber of {@link changes}.
   *
   * @param event - the element change event to emit
   */
  emit(event: ElementChangeEvent): void {
    this.changesSubject.next(event);
  }

  /**
   * Gets the element change events emitted by {@link emit}.
   *
   * @returns an observable of the element change events
   */
  changes(): Observable<ElementChangeEvent> {
    return this.changesSubject.asObservable();
  }
}
