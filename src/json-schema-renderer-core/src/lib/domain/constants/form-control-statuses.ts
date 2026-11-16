import { type FormControlStatus } from '@angular/forms';

export const FormControlStatuses = {
  Valid: 'VALID',
  Invalid: 'INVALID',
  Pending: 'PENDING',
  Disabled: 'DISABLED',
} as const satisfies { readonly [key: string]: FormControlStatus };
