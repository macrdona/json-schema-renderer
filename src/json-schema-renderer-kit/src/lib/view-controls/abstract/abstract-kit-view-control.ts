import { Directive, effect } from '@angular/core';
import { AbstractCustomViewControl, JsonSchemaType } from '@macrdona/json-schema-renderer-core';
import { assertCompatibleSchemaType } from '../../shared/schema-type-compatibility';

@Directive()
export abstract class AbstractKitViewControl extends AbstractCustomViewControl {
  protected readonly compatibleSchemaTypes: readonly JsonSchemaType[] = [];

  constructor() {
    super();

    effect(() => {
      this.validateSchemaTypeCompatibility(this.uiElement().controlId);
    });
  }

  protected validateSchemaTypeCompatibility(controlId: string): void {
    assertCompatibleSchemaType(
      this.schemaApi.getPropertySchema(controlId),
      controlId,
      this.compatibleSchemaTypes,
    );
  }
}
