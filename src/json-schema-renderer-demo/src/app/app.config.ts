import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideJsonSchemaRendererKit } from '@macrdona/json-schema-renderer-kit';

export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), ...provideJsonSchemaRendererKit()],
};
