import { inject, Injectable } from '@angular/core';
import { ControlReadyService } from '../control-ready-service/control-ready-service';

@Injectable()
export class ControlReadyApi {
  private readonly controlReadyService = inject(ControlReadyService);

  markReady(controlId: string): void {
    this.controlReadyService.markReady(controlId);
  }
}
