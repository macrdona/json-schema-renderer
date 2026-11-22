import { JsonSchema, JsonSchemaType } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../errors';
import { primaryType } from '../validators/validator-utils';

export const IncompatibleSchemaTypeMessage = (
  controlId: string,
  type: string,
  compatibleTypes: readonly JsonSchemaType[],
): string =>
  `Control "${controlId}" has schema type "${type}" which is incompatible with [${compatibleTypes.join(', ')}].`;

export function assertCompatibleSchemaType(
  schema: JsonSchema,
  controlId: string,
  compatibleTypes: readonly JsonSchemaType[],
): void {
  if (compatibleTypes.length === 0) {
    return;
  }

  const type = primaryType(schema);
  if (type === null || !compatibleTypes.includes(type)) {
    throw new JsonSchemaRendererKitError(
      IncompatibleSchemaTypeMessage(controlId, type ?? String(schema.type), compatibleTypes),
    );
  }
}
