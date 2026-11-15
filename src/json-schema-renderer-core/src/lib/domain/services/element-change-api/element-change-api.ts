import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ElementChangeEvent } from '../../models';
import { ElementChangeService } from '../element-change-service/element-change-service';

@Injectable()
export class ElementChangeApi {
  private readonly elementChangeService = inject(ElementChangeService);

  changes(): Observable<ElementChangeEvent> {
    return this.elementChangeService.changes();
  }
}
