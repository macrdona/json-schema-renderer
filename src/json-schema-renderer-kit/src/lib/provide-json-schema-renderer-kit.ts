import { Provider } from '@angular/core';
import { CUSTOM_VALIDATORS_TOKENS } from '@macrdona/json-schema-renderer-core';
import { KIT_VALIDATORS } from './validators';

/**
 * Registers the kit validators against the core validator token. Spread the result into the
 * application providers. Layouts, content, form controls, and view controls are not included;
 * register those with the core element tokens in the application that renders them.
 *
 * @returns the validator providers
 */
export function provideJsonSchemaRendererKit(): Provider[] {
  return KIT_VALIDATORS.map((validator) => ({
    provide: CUSTOM_VALIDATORS_TOKENS,
    useValue: validator,
    multi: true,
  }));
}
