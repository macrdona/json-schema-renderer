const LIBRARY_LOG_PREFIX = '[json-schema-renderer]';

export class JsonSchemaRendererCoreError extends Error {
  constructor(message: string) {
    super(`${LIBRARY_LOG_PREFIX} ${message}`);
    this.name = 'JsonSchemaRendererCoreError';
  }
}
