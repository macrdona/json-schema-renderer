const LIBRARY_LOG_PREFIX = '[json-schema-renderer]';

export class JsonSchemaRendererKitError extends Error {
  constructor(message: string) {
    super(`${LIBRARY_LOG_PREFIX} ${message}`);
    this.name = 'JsonSchemaRendererKitError';
  }
}
