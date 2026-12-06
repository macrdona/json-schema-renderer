const LIBRARY_LOG_PREFIX = '[json-schema-renderer-demo]';

export class JsonSchemaRendererDemoError extends Error {
  constructor(message: string) {
    super(`${LIBRARY_LOG_PREFIX} ${message}`);
    this.name = 'JsonSchemaRendererDemoError';
  }
}
