import { DestroyRef, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TriggerEvent } from '../../constants';
import {
  BindingType,
  ElementChangeBinding,
  JsonSchemaRendererCoreError,
  RenderType,
  ViewModelBinding,
  ViewModelSchema,
} from '../../models';
import { ConditionEvaluationService } from '../condition-evaluation-service/condition-evaluation-service';
import { ControlActionService } from '../control-action-service/control-action-service';
import { ElementChangeService } from '../element-change-service/element-change-service';
import { FormService } from '../form-service/form-service';
import { LoggerService } from '../logger-service/logger-service';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';
import { ViewDataService } from '../view-data-service/view-data-service';

interface RegisteredBinding {
  bindingId: number;
  controlId: string;
  binding: ViewModelBinding;
}

const MissingControlWarning = (controlId: string): string =>
  `Control id "${controlId}" was not found. All bindings for this control were omitted.`;
const SelfWatchMessage = (controlId: string): string =>
  `Control action binding for "${controlId}" cannot watch itself.`;
const MissingWatchFieldMessage = (propertyId: string): string =>
  `Watched property "${propertyId}" was not found in the form.`;
const ControlActionUnsupportedForViewMessage = (controlId: string): string =>
  `Control action binding for "${controlId}" is not supported in a view and was omitted.`;
const OnChangeUnsupportedForViewMessage = (controlId: string): string =>
  `OnChange trigger for "${controlId}" is not supported in a view and was omitted.`;
const MissingWatchFieldsWarning = (controlId: string): string =>
  `Binding for "${controlId}" is missing watchFields and was not registered for value changes.`;
const ElementChangeExecutedMessage = (
  controlId: string,
  change: string,
  bindingId: number,
  watchedField: string | null,
): string =>
  `Executing elementChange "${change}" for control "${controlId}" (bindingId=${bindingId}, watchedField=${watchedField}).`;
const ControlActionExecutedMessage = (
  controlId: string,
  action: string,
  bindingId: number,
  watchedField: string | null,
): string =>
  `Executing controlAction "${action}" for control "${controlId}" (bindingId=${bindingId}, watchedField=${watchedField}).`;
const BindingExecutionErrorMessage = (
  controlId: string,
  bindingId: number,
  error: unknown,
): string =>
  `Failed to process binding ${bindingId} for control "${controlId}": ${
    error instanceof Error ? error.message : String(error)
  }`;
const AlreadyRegisteredMessage = 'View model bindings have already been registered.';
const AlreadyStartedMessage = 'View model bindings have already been started.';

/**
 * This is a per-instance service that registers the view model bindings and executes them when their trigger fires.
 *
 * Bindings with an onInit or always trigger are executed once when the bindings are started. Bindings with an onChange or always trigger
 * are executed every time one of their watched fields changes. Views do not support control action bindings or onChange triggers.
 */
@Injectable()
export class BindingEvaluationService {
  private readonly conditionEvaluationService = inject(ConditionEvaluationService);
  private readonly elementChangeService = inject(ElementChangeService);
  private readonly logger = inject(LoggerService);
  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formService = inject(FormService, { optional: true });
  private readonly viewDataService = inject(ViewDataService, { optional: true });
  private readonly controlActionService = inject(ControlActionService, { optional: true });

  private nextBindingId = 1;
  private readonly initialBindings: RegisteredBinding[] = [];
  private readonly watchBindings = new Map<string, RegisteredBinding[]>();
  private registered = false;
  private started = false;

  /**
   * Registers the bindings of the view model schema. Bindings for controls that do not exist are omitted and logged as warnings, and
   * bindings that are not supported in a view are omitted and logged as debug messages.
   *
   * @param schema - the view model schema as provided in the form or view definition
   * @see start
   * @throws {JsonSchemaRendererCoreError} when the bindings have already been registered, the system configuration has not been initialized,
   * a control action binding watches its own control, or a watched field is not a control in the form
   * @throws {InvalidPropertyIdError} when a control identifier or watched field is invalid
   */
  register(schema: ViewModelSchema | undefined): void {
    if (this.registered) {
      throw new JsonSchemaRendererCoreError(AlreadyRegisteredMessage);
    }

    this.registered = true;

    if (schema === undefined) {
      return;
    }

    const isView = this.systemConfigurationService.getRenderType() === RenderType.View;

    for (const control of schema.controls) {
      if (!this.controlExists(control.controlId)) {
        this.logger.warn(MissingControlWarning(control.controlId));
        continue;
      }

      for (const binding of control.bindings) {
        if (isView && binding.type === BindingType.ControlAction) {
          this.logger.debug(ControlActionUnsupportedForViewMessage(control.controlId));
          continue;
        }

        const trigger = binding.rule.trigger;
        if (isView && trigger.event === TriggerEvent.OnChange) {
          this.logger.debug(OnChangeUnsupportedForViewMessage(control.controlId));
          continue;
        }

        const registered = this.createRegisteredBinding(control.controlId, binding);

        if (trigger.event === TriggerEvent.OnInit || trigger.event === TriggerEvent.Always) {
          this.initialBindings.push(registered);
        }

        if (
          !isView &&
          (trigger.event === TriggerEvent.OnChange || trigger.event === TriggerEvent.Always)
        ) {
          this.registerWatchBindings(registered);
        }
      }
    }
  }

  /**
   * Starts watching the value changes of the watched fields, and executes the initial bindings. Errors thrown while executing a binding
   * are logged and do not stop other bindings from executing.
   *
   * @see register
   * @throws {JsonSchemaRendererCoreError} when the bindings have already been started, or the system configuration has not been initialized
   */
  start(): void {
    if (this.started) {
      throw new JsonSchemaRendererCoreError(AlreadyStartedMessage);
    }

    this.started = true;
    this.startWatchers();
    this.executeInitialBindings();
  }

  private createRegisteredBinding(controlId: string, binding: ViewModelBinding): RegisteredBinding {
    const registered: RegisteredBinding = {
      bindingId: this.nextBindingId,
      controlId,
      binding,
    };
    this.nextBindingId += 1;
    return registered;
  }

  private registerWatchBindings(registered: RegisteredBinding): void {
    const trigger = registered.binding.rule.trigger;
    if (trigger.event === TriggerEvent.OnInit) {
      return;
    }

    if (!('watchFields' in trigger)) {
      this.logger.warn(MissingWatchFieldsWarning(registered.controlId));
      return;
    }

    for (const watchField of trigger.watchFields) {
      if (
        registered.binding.type === BindingType.ControlAction &&
        watchField === registered.controlId
      ) {
        throw new JsonSchemaRendererCoreError(SelfWatchMessage(registered.controlId));
      }

      if (this.formService?.hasControl(watchField) !== true) {
        throw new JsonSchemaRendererCoreError(MissingWatchFieldMessage(watchField));
      }

      const existing = this.watchBindings.get(watchField) ?? [];
      existing.push(registered);
      this.watchBindings.set(watchField, existing);
    }
  }

  private startWatchers(): void {
    if (this.systemConfigurationService.getRenderType() === RenderType.View) {
      return;
    }

    for (const watchField of this.watchBindings.keys()) {
      this.formService
        ?.valueChanges(watchField)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((value) => {
          const bindings = this.watchBindings.get(watchField) ?? [];
          const propertyOverrides = { [watchField]: value };
          for (const registered of bindings) {
            this.executeBinding(registered, watchField, propertyOverrides);
          }
        });
    }
  }

  private executeInitialBindings(): void {
    while (this.initialBindings.length > 0) {
      const registered = this.initialBindings.shift();
      if (registered !== undefined) {
        this.executeBinding(registered, null);
      }
    }
  }

  private executeBinding(
    registered: RegisteredBinding,
    watchedField: string | null,
    propertyOverrides?: Readonly<Record<string, unknown>>,
  ): void {
    const correlationId = crypto.randomUUID();

    try {
      const conditionMet = this.conditionEvaluationService.evaluate(
        registered.binding.rule.condition,
        correlationId,
        propertyOverrides,
      );

      if (registered.binding.type === BindingType.ElementChange) {
        this.logger.debug(
          ElementChangeExecutedMessage(
            registered.controlId,
            registered.binding.change,
            registered.bindingId,
            watchedField,
          ),
          correlationId,
        );
        this.emitElementChange(
          registered.controlId,
          registered.bindingId,
          registered.binding,
          watchedField,
          conditionMet,
          correlationId,
        );
      }

      if (registered.binding.type === BindingType.ControlAction && conditionMet) {
        this.logger.debug(
          ControlActionExecutedMessage(
            registered.controlId,
            registered.binding.action,
            registered.bindingId,
            watchedField,
          ),
          correlationId,
        );
        this.controlActionService?.execute(registered.controlId, registered.binding, correlationId);
      }
    } catch (error) {
      this.logger.error(
        BindingExecutionErrorMessage(registered.controlId, registered.bindingId, error),
        correlationId,
      );
    }
  }

  private emitElementChange(
    controlId: string,
    bindingId: number,
    binding: ElementChangeBinding,
    watchedField: string | null,
    conditionMet: boolean,
    correlationId: string,
  ): void {
    this.elementChangeService.emit({
      controlId,
      watchedField,
      conditionMet,
      change: binding.change,
      payload: binding.payload,
      correlationId,
      bindingId,
    });
  }

  private controlExists(controlId: string): boolean {
    if (this.systemConfigurationService.getRenderType() === RenderType.Form) {
      return this.formService?.hasControl(controlId) === true;
    }

    return this.viewDataService?.hasProperty(controlId) === true;
  }
}
