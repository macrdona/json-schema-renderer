import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { ElementChangeEvent } from '../../models';

@Injectable()
export class ElementChangeService {
  private readonly changesSubject = new Subject<ElementChangeEvent>();

  emit(event: ElementChangeEvent): void {
    this.changesSubject.next(event);
  }

  changes(): Observable<ElementChangeEvent> {
    return this.changesSubject.asObservable();
  }
}
