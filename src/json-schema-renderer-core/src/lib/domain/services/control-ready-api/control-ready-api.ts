import { inject, Injectable } from '@angular/core';
import { ControlReadyService } from '../control-ready-service/control-ready-service';

/**
 * Public API used by custom form controls to signal they have finished initializing. Once every control declared in the
 * UI schema has been marked ready, the view model bindings are started.
 */
@Injectable()
export class ControlReadyApi {
  private readonly controlReadyService = inject(ControlReadyService);

  /**
   * Marks a control as ready. Unknown control identifiers and controls that are already marked ready are ignored.
   *
   * @param controlId - the identifier of the control declared in the UI schema
   */
  markReady(controlId: string): void {
    this.controlReadyService.markReady(controlId);
  }
}
