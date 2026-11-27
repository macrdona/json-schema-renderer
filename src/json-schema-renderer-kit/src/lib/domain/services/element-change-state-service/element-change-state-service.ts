import { Injectable } from '@angular/core';
import { ElementChangeEvent } from '@macrdona/json-schema-renderer-core';
import { Observable, Subject } from 'rxjs';
import { ElementChangeState, ElementChangeStateEntry } from '../../models';

/**
 * Applies element change events to a control's tracked state, and broadcasts that state. A control can hold multiple entries of the
 * same change (for example two bindings that both hide it). An entry is only removed by an event with the same `bindingId` whose
 * condition is not met.
 *
 * Controls and view elements publish their current entries with the form or view instance identifier.
 */
@Injectable({ providedIn: 'root' })
export class ElementChangeStateService {
  readonly #changes$ = new Subject<ElementChangeState>();

  /**
   * Applies an element change event to the current entries. When the condition is met, the entry for the event's `bindingId` is added
   * or replaced. When the condition is not met, only the entry with that `bindingId` is removed.
   *
   * @param entries - the current element change state entries of the control
   * @param event - the element change event to apply
   * @returns the updated entries
   * @see has
   * @see emit
   */
  apply(
    entries: readonly ElementChangeStateEntry[],
    event: ElementChangeEvent,
  ): readonly ElementChangeStateEntry[] {
    const withoutBinding = entries.filter((entry) => entry.bindingId !== event.bindingId);
    if (!event.conditionMet) {
      return withoutBinding;
    }

    return [...withoutBinding, { bindingId: event.bindingId, change: event.change }];
  }

  /**
   * Checks whether the entries contain at least one entry for the given change.
   *
   * @param entries - the current element change state entries of the control
   * @param change - the element change to look for
   * @returns whether the change is present
   * @see apply
   */
  has(entries: readonly ElementChangeStateEntry[], change: string): boolean {
    return entries.some((entry) => entry.change === change);
  }

  /**
   * Publishes the current element change entries of a control or view element.
   *
   * @param instanceId - the identifier of the form or view instance
   * @param elementId - the identifier of the control or view element
   * @param entries - the current element change state entries of the element
   * @see changes
   */
  emit(instanceId: string, elementId: string, entries: readonly ElementChangeStateEntry[]): void {
    this.#changes$.next({ instanceId, elementId, entries });
  }

  /**
   * Gets the element change state published by controls and view elements.
   *
   * @returns an observable of the published element change state
   * @see emit
   */
  changes(): Observable<ElementChangeState> {
    return this.#changes$.asObservable();
  }
}
