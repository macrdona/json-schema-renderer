import { Injectable } from '@angular/core';
import { BehaviorSubject, filter, map, Observable, take } from 'rxjs';
import { ElementType, JsonSchemaRendererCoreError, UiSchema } from '../../models';

const AlreadyInitializedMessage = 'Control ready tracking has already been initialized.';

/**
 * This is a per-instance service that tracks which controls declared in the UI schema have finished initializing, and notifies
 * subscribers once every control is ready.
 */
@Injectable()
export class ControlReadyService {
  private readonly expectedControlIds = new Set<string>();
  private readonly readyControlIds = new Set<string>();
  private readonly allReadySubject = new BehaviorSubject<boolean>(false);
  private initialized = false;

  /**
   * Collects the control identifiers of every control element in the UI schema, including those nested in layouts.
   * When the UI schema has no control elements, all controls are considered ready immediately.
   *
   * @param uiSchema - the UI schema as provided in the form or view definition
   * @see whenAllReady
   * @throws {JsonSchemaRendererCoreError} when control ready tracking has already been initialized
   */
  initialize(uiSchema: UiSchema): void {
    if (this.initialized) {
      throw new JsonSchemaRendererCoreError(AlreadyInitializedMessage);
    }

    this.collectControlIds(uiSchema).forEach((controlId) => {
      this.expectedControlIds.add(controlId);
    });
    this.initialized = true;
    this.allReadySubject.next(this.expectedControlIds.size === 0);
  }

  /**
   * Marks a control as ready. Unknown control identifiers and controls that are already marked ready are ignored.
   *
   * @param controlId - the identifier of the control declared in the UI schema
   * @see whenAllReady
   */
  markReady(controlId: string): void {
    if (!this.expectedControlIds.has(controlId) || this.readyControlIds.has(controlId)) {
      return;
    }

    this.readyControlIds.add(controlId);

    if (this.readyControlIds.size === this.expectedControlIds.size) {
      this.allReadySubject.next(true);
    }
  }

  /**
   * Notifies once every control collected by {@link initialize} has been marked ready by {@link markReady}.
   *
   * @returns an observable that emits once and completes when all controls are ready
   */
  whenAllReady(): Observable<void> {
    return this.allReadySubject.pipe(
      filter((isReady) => isReady),
      take(1),
      map(() => undefined),
    );
  }

  private collectControlIds(uiSchema: UiSchema): string[] {
    if (uiSchema.elementType === ElementType.Control) {
      return [uiSchema.controlId];
    }

    if (uiSchema.elementType === ElementType.Layout) {
      return uiSchema.elements.flatMap((element) => this.collectControlIds(element));
    }

    return [];
  }
}
