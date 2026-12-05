import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideJsonSchemaRendererKit } from '@macrdona/json-schema-renderer-kit';
import { provideDemoElements } from './elements';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    ...provideJsonSchemaRendererKit(),
    ...provideDemoElements(),
  ],
};
