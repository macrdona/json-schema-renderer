import { FormSubmitStatus } from '../constants/form-submit-status';
import { type FormSubmitControlError } from './validation';

export type FormSubmitResult =
  | {
      status: typeof FormSubmitStatus.Invalid;
      errors: FormSubmitControlError[];
    }
  | {
      status: typeof FormSubmitStatus.Valid;
      data: Record<string, unknown>;
    };
