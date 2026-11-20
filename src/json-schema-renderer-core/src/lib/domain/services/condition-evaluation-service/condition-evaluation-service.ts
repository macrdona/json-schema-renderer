import { inject, Injectable } from '@angular/core';
import { ConditionOperator } from '../../constants';
import {
  CompoundCondition,
  JsonSchemaRendererError,
  RenderType,
  SimpleCondition,
  ViewModelCondition,
} from '../../models';
import { FormService } from '../form-service/form-service';
import { LoggerService } from '../logger-service/logger-service';
import { SupplementalDataService } from '../supplemental-data-service/supplemental-data-service';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';
import { ViewDataService } from '../view-data-service/view-data-service';

const UnresolvedPropertyWarning = (propertyId: string): string =>
  `Unable to resolve property "${propertyId}" for condition evaluation.`;
const UnsupportedInOperatorWarning = (propertyId: string): string =>
  `Operator in/nin is only supported for a form array of form controls at "${propertyId}".`;
const UnsupportedComparisonWarning = (propertyId: string, operator: string): string =>
  `Operator "${operator}" only supports number values for property "${propertyId}".`;
const UnsupportedRgxWarning = (propertyId: string): string =>
  `Operator "rgx" only supports string values for property "${propertyId}".`;
const InvalidRgxWarning = (propertyId: string, pattern: string): string =>
  `Operator "rgx" received an invalid pattern "${pattern}" for property "${propertyId}".`;
const UnknownConditionMessage = 'Unable to evaluate an unrecognized condition shape.';

interface ResolvedProperty {
  found: boolean;
  value: unknown;
}

@Injectable()
export class ConditionEvaluationService {
  private readonly logger = inject(LoggerService);
  private readonly supplementalDataService = inject(SupplementalDataService);
  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private readonly formService = inject(FormService, { optional: true });
  private readonly viewDataService = inject(ViewDataService, { optional: true });

  evaluate(
    condition: ViewModelCondition,
    correlationId?: string,
    propertyOverrides?: Readonly<Record<string, unknown>>,
  ): boolean {
    if (this.isSimpleCondition(condition)) {
      return this.evaluateSimple(condition, correlationId, propertyOverrides);
    }

    return this.evaluateCompound(condition, correlationId, propertyOverrides);
  }

  private evaluateSimple(
    condition: SimpleCondition,
    correlationId?: string,
    propertyOverrides?: Readonly<Record<string, unknown>>,
  ): boolean {
    const resolved = this.resolveProperty(condition.propertyId, propertyOverrides);
    if (!resolved.found) {
      this.logger.warn(UnresolvedPropertyWarning(condition.propertyId), correlationId);
      return false;
    }

    switch (condition.operator) {
      case ConditionOperator.Eq:
        return resolved.value === condition.value;
      case ConditionOperator.Ne:
        return resolved.value !== condition.value;
      case ConditionOperator.Gt:
      case ConditionOperator.Gte:
      case ConditionOperator.Lt:
      case ConditionOperator.Lte:
        return this.evaluateNumeric(
          condition.propertyId,
          condition.operator,
          resolved.value,
          condition.value,
          correlationId,
        );
      case ConditionOperator.Rgx:
        return this.evaluateRegex(
          condition.propertyId,
          resolved.value,
          condition.value,
          correlationId,
        );
      case ConditionOperator.In:
        return this.evaluateMembership(
          condition.propertyId,
          resolved.value,
          condition.value,
          true,
          correlationId,
        );
      case ConditionOperator.Nin:
        return this.evaluateMembership(
          condition.propertyId,
          resolved.value,
          condition.value,
          false,
          correlationId,
        );
      default:
        return false;
    }
  }

  private evaluateCompound(
    condition: CompoundCondition,
    correlationId?: string,
    propertyOverrides?: Readonly<Record<string, unknown>>,
  ): boolean {
    if ('const' in condition) {
      return condition.const === true;
    }

    if ('not' in condition) {
      return !this.evaluate(condition.not, correlationId, propertyOverrides);
    }

    if ('allOf' in condition) {
      return condition.allOf.every((entry) =>
        this.evaluate(entry, correlationId, propertyOverrides),
      );
    }

    if ('anyOf' in condition) {
      return condition.anyOf.some((entry) =>
        this.evaluate(entry, correlationId, propertyOverrides),
      );
    }

    this.logger.error(UnknownConditionMessage);
    throw new JsonSchemaRendererError(UnknownConditionMessage);
  }

  private evaluateNumeric(
    propertyId: string,
    operator: ConditionOperator,
    left: unknown,
    right: unknown,
    correlationId?: string,
  ): boolean {
    if (typeof left !== 'number' || typeof right !== 'number') {
      this.logger.warn(UnsupportedComparisonWarning(propertyId, operator), correlationId);
      return false;
    }

    switch (operator) {
      case ConditionOperator.Gt:
        return left > right;
      case ConditionOperator.Gte:
        return left >= right;
      case ConditionOperator.Lt:
        return left < right;
      case ConditionOperator.Lte:
        return left <= right;
      default:
        return false;
    }
  }

  private evaluateRegex(
    propertyId: string,
    propertyValue: unknown,
    pattern: unknown,
    correlationId?: string,
  ): boolean {
    if (typeof propertyValue !== 'string' || typeof pattern !== 'string') {
      this.logger.warn(UnsupportedRgxWarning(propertyId), correlationId);
      return false;
    }

    try {
      return new RegExp(pattern).test(propertyValue);
    } catch {
      this.logger.warn(InvalidRgxWarning(propertyId, pattern), correlationId);
      return false;
    }
  }

  private evaluateMembership(
    propertyId: string,
    propertyValue: unknown,
    schemaValue: unknown,
    expectIn: boolean,
    correlationId?: string,
  ): boolean {
    if (!this.isSupportedMembershipTarget(propertyId, propertyValue)) {
      this.logger.warn(UnsupportedInOperatorWarning(propertyId), correlationId);
      return false;
    }

    const candidates = Array.isArray(schemaValue) ? schemaValue : [schemaValue];
    if (candidates.length === 0 || !candidates.every((entry) => this.isPrimitive(entry))) {
      this.logger.warn(UnsupportedInOperatorWarning(propertyId), correlationId);
      return false;
    }

    if (!Array.isArray(propertyValue)) {
      this.logger.warn(UnsupportedInOperatorWarning(propertyId), correlationId);
      return false;
    }

    const isMember = candidates.some((entry) => propertyValue.includes(entry));
    return expectIn ? isMember : !isMember;
  }

  private isSupportedMembershipTarget(propertyId: string, propertyValue: unknown): boolean {
    if (this.systemConfigurationService.getRenderType() === RenderType.Form) {
      return this.formService?.isFormArrayOfControls(propertyId) === true;
    }

    return Array.isArray(propertyValue) && propertyValue.every((entry) => this.isPrimitive(entry));
  }

  private resolveProperty(
    propertyId: string,
    propertyOverrides?: Readonly<Record<string, unknown>>,
  ): ResolvedProperty {
    if (
      propertyOverrides !== undefined &&
      Object.prototype.hasOwnProperty.call(propertyOverrides, propertyId)
    ) {
      return { found: true, value: propertyOverrides[propertyId] };
    }

    const renderType = this.systemConfigurationService.getRenderType();
    if (renderType === RenderType.Form && this.formService?.hasControl(propertyId) === true) {
      return { found: true, value: this.formService.getValue(propertyId) };
    }

    if (renderType === RenderType.View && this.viewDataService?.hasProperty(propertyId) === true) {
      return { found: true, value: this.viewDataService.getValue(propertyId) };
    }

    const supplementalValue = this.supplementalDataService.getValue(propertyId);
    if (supplementalValue !== undefined) {
      return { found: true, value: supplementalValue };
    }

    return { found: false, value: undefined };
  }

  private isSimpleCondition(condition: ViewModelCondition): condition is SimpleCondition {
    return 'propertyId' in condition && 'operator' in condition && 'value' in condition;
  }

  private isPrimitive(value: unknown): value is boolean | number | string | null {
    return (
      value === null ||
      typeof value === 'boolean' ||
      typeof value === 'number' ||
      typeof value === 'string'
    );
  }
}
