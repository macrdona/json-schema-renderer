import { type FormControlStatus } from '@angular/forms';
import { FormControlEventType } from '../constants';

export type FormControlEvent =
  | {
      type: typeof FormControlEventType.ValueChange;
      value: unknown;
    }
  | {
      type: typeof FormControlEventType.StatusChange;
      status: FormControlStatus;
    }
  | {
      type: typeof FormControlEventType.TouchedChange;
      touched: boolean;
    }
  | {
      type: typeof FormControlEventType.PristineChange;
      pristine: boolean;
    }
  | {
      type: typeof FormControlEventType.FormSubmit;
    };
