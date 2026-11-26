import { computed, DestroyRef, Directive, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractCustomLayout, ElementType, UiSchema } from '@macrdona/json-schema-renderer-core';
import { filter } from 'rxjs';
import { ElementChange } from '../../constants';
import { ElementChangeStateEntry } from '../../domain/models';
import { ElementChangeStateService } from '../../domain/services';

/**
 * Base class for the kit layouts. It listens to the element change state of near child controls, hides a near child when that
 * child is hidden, and hides itself when every hideable near child is hidden. Content children are not hidden on their own; they
 * are hidden with the layout host when the layout is hidden. The layout is not destroyed when it is hidden.
 *
 * Properties:
 * - `isHidden` (protected): a signal of whether every hideable near child is hidden
 *
 * Methods:
 * - `isChildHidden(index)` (protected): checks whether the near child at the given index is hidden
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractCustomLayout}
 */
@Directive()
export abstract class AbstractKitLayout extends AbstractCustomLayout {
  protected readonly destroyRef = inject(DestroyRef);
  protected readonly elementChangeStateService = inject(ElementChangeStateService);
  private readonly instanceId = this.systemConfigurationApi.getInstanceId();
  private readonly childEntries = signal<ReadonlyMap<string, readonly ElementChangeStateEntry[]>>(
    new Map(),
  );
  private readonly childElementIds = computed(() =>
    firstLevelControlIds(this.uiElement().elements),
  );

  protected readonly isHidden = computed(() => this.areAllNearChildrenHidden());

  constructor() {
    super();

    this.elementChangeStateService
      .changes()
      .pipe(
        filter(
          (state) =>
            state.instanceId === this.instanceId && this.childElementIds().has(state.elementId),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((state) => {
        this.childEntries.update((current) => {
          const next = new Map(current);
          next.set(state.elementId, state.entries);
          return next;
        });
      });
  }

  /**
   * Checks whether the near child at the given index is hidden. Content children are not hidden on their own. A nested layout is
   * hidden when every one of its hideable near children is hidden.
   *
   * @param index - the index of the child in the layout's elements
   * @returns whether the child is hidden
   */
  protected isChildHidden(index: number): boolean {
    const element = this.uiElement().elements[index];
    if (element === undefined) {
      return false;
    }

    return this.isElementHidden(element);
  }

  /**
   * Checks whether every hideable near child of the layout is hidden. Content children are ignored, so a layout that contains
   * content still hides when every control and nested layout is hidden. An empty layout, or a layout that contains only content, is
   * not considered hidden.
   *
   * @returns whether every hideable near child is hidden
   * @see isChildHidden
   */
  private areAllNearChildrenHidden(): boolean {
    this.childEntries();
    return this.areHideableChildrenHidden(this.uiElement().elements);
  }

  private isElementHidden(element: UiSchema): boolean {
    if (element.elementType === ElementType.Content) {
      return false;
    }

    if (element.elementType === ElementType.Control) {
      return this.elementChangeStateService.has(
        this.childEntries().get(element.controlId) ?? [],
        ElementChange.Hidden,
      );
    }

    return this.areHideableChildrenHidden(element.elements);
  }

  private areHideableChildrenHidden(elements: readonly UiSchema[]): boolean {
    const hideable = elements.filter((element) => element.elementType !== ElementType.Content);
    if (hideable.length === 0) {
      return false;
    }

    return hideable.every((element) => this.isElementHidden(element));
  }
}

function firstLevelControlIds(elements: readonly UiSchema[]): ReadonlySet<string> {
  const ids = new Set<string>();

  for (const element of elements) {
    collectNearestControlIds(element, ids);
  }

  return ids;
}

function collectNearestControlIds(element: UiSchema, ids: Set<string>): void {
  if (element.elementType === ElementType.Control) {
    ids.add(element.controlId);
    return;
  }

  if (element.elementType !== ElementType.Layout || element.elements.length === 0) {
    return;
  }

  const hasControl = element.elements.some((child) => child.elementType === ElementType.Control);
  if (hasControl) {
    for (const child of element.elements) {
      if (child.elementType === ElementType.Control) {
        ids.add(child.controlId);
      }
    }
    return;
  }

  for (const child of element.elements) {
    collectNearestControlIds(child, ids);
  }
}
