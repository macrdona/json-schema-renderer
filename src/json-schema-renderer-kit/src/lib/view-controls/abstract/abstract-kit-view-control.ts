import { Directive, effect } from '@angular/core';
import { AbstractCustomViewControl, JsonSchemaType } from '@macrdona/json-schema-renderer-core';
import { assertCompatibleSchemaType } from '../../shared/schema-type-compatibility';

/**
 * Base class for the kit view controls. Subclasses declare the schema types they support in `compatibleSchemaTypes`. The property schema
 * of the control is checked against them every time the UI element changes, and a {@link JsonSchemaRendererKitError} is thrown when it is
 * not compatible.
 *
 * Properties:
 * - `compatibleSchemaTypes` (protected): the schema types the control's property can have. Defaults to an empty array (no check).
 *
 * Methods:
 * - `validateSchemaTypeCompatibility(controlId)` (protected): checks the property schema against `compatibleSchemaTypes`
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractCustomViewControl}
 */
@Directive()
export abstract class AbstractKitViewControl extends AbstractCustomViewControl {
  protected readonly compatibleSchemaTypes: readonly JsonSchemaType[] = [];

  constructor() {
    super();

    effect(() => {
      this.validateSchemaTypeCompatibility(this.uiElement().controlId);
    });
  }

  /**
   * Checks that the property schema of the control is one of the `compatibleSchemaTypes`. No check is made when no compatible types
   * are declared. Subclasses can override this method to add further checks (e.g. on array items).
   *
   * @param controlId - the identifier of the control
   * @throws {JsonSchemaRendererKitError} when the property schema type is not one of the compatible schema types
   * @throws {InvalidPropertyIdError} when the control identifier does not match a property in the data schema
   */
  protected validateSchemaTypeCompatibility(controlId: string): void {
    assertCompatibleSchemaType(
      this.schemaApi.getPropertySchema(controlId),
      controlId,
      this.compatibleSchemaTypes,
    );
  }
}
