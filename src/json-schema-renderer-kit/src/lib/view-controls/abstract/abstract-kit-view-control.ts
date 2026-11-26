import { computed, DestroyRef, Directive, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractCustomViewControl,
  ElementChangeApi,
  ElementChangeEvent,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import { filter } from 'rxjs';
import { ElementChange } from '../../constants';
import { ElementChangeStateEntry } from '../../domain/models';
import { ElementChangeStateService } from '../../domain/services';
import { assertCompatibleSchemaType } from '../../shared/schema-type-compatibility';

/**
 * Base class for the kit view controls. Subclasses declare the schema types they support in `compatibleSchemaTypes`. The property schema
 * of the control is checked against them every time the UI element changes, and a {@link JsonSchemaRendererKitError} is thrown when it is
 * not compatible. Element change events targeting the control are tracked, and a hidden change hides the control without destroying it.
 *
 * Properties:
 * - `compatibleSchemaTypes` (protected): the schema types the control's property can have. Defaults to an empty array (no check).
 * - `isHidden` (protected): a signal of whether the control has an active hidden element change
 *
 * Methods:
 * - `validateSchemaTypeCompatibility(controlId)` (protected): checks the property schema against `compatibleSchemaTypes`
 * - `onElementChange(event)` (protected): records the element change event on this control's state
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractCustomViewControl}
 */
@Directive()
export abstract class AbstractKitViewControl extends AbstractCustomViewControl {
  protected readonly compatibleSchemaTypes: readonly JsonSchemaType[] = [];
  protected readonly destroyRef = inject(DestroyRef);
  protected readonly elementChangeApi = inject(ElementChangeApi);
  protected readonly elementChangeStateService = inject(ElementChangeStateService);
  protected readonly elementChangeEntries = signal<readonly ElementChangeStateEntry[]>([]);
  protected readonly isHidden = computed(() =>
    this.elementChangeStateService.has(this.elementChangeEntries(), ElementChange.Hidden),
  );

  constructor() {
    super();

    effect(() => {
      this.validateSchemaTypeCompatibility(this.uiElement().controlId);
    });

    this.elementChangeApi
      .changes()
      .pipe(
        filter((event) => event.controlId === this.uiElement().controlId),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        this.onElementChange(event);
      });
  }

  /**
   * Records an element change event on this control's state. Subclasses can override this method to react to specific changes,
   * and should call `super.onElementChange(event)` so the event is still tracked.
   *
   * @param event - the element change event targeting this control
   * @see ElementChangeApi
   */
  protected onElementChange(event: ElementChangeEvent): void {
    const entries = this.elementChangeStateService.apply(this.elementChangeEntries(), event);
    this.elementChangeEntries.set(entries);
    this.elementChangeStateService.emit(
      this.systemConfigurationApi.getInstanceId(),
      this.uiElement().controlId,
      entries,
    );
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
