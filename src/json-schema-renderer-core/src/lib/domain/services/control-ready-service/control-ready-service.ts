import { Injectable } from '@angular/core';
import { BehaviorSubject, filter, map, Observable, take } from 'rxjs';
import { ElementType, UiSchema } from '../../models';

@Injectable()
export class ControlReadyService {
  private readonly expectedControlIds = new Set<string>();
  private readonly readyControlIds = new Set<string>();
  private readonly allReadySubject = new BehaviorSubject<boolean>(false);

  initialize(uiSchema: UiSchema): void {
    this.expectedControlIds.clear();
    this.readyControlIds.clear();
    this.collectControlIds(uiSchema).forEach((controlId) => {
      this.expectedControlIds.add(controlId);
    });
    this.allReadySubject.next(this.expectedControlIds.size === 0);
  }

  markReady(controlId: string): void {
    if (!this.expectedControlIds.has(controlId) || this.readyControlIds.has(controlId)) {
      return;
    }

    this.readyControlIds.add(controlId);

    if (this.readyControlIds.size === this.expectedControlIds.size) {
      this.allReadySubject.next(true);
    }
  }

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
