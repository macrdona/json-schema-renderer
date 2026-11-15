import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { ConditionOperator } from '../../constants';
import { RenderType } from '../../models';
import { FormService } from '../form-service/form-service';
import { LoggerService } from '../logger-service/logger-service';
import { SupplementalDataService } from '../supplemental-data-service/supplemental-data-service';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';
import { ViewDataService } from '../view-data-service/view-data-service';
import { ConditionEvaluationService } from './condition-evaluation-service';

describe('ConditionEvaluationServiceTests', () => {
  let service: ConditionEvaluationService;
  let formService: Mocked<FormService>;
  let viewDataService: Mocked<ViewDataService>;
  let supplementalDataService: Mocked<SupplementalDataService>;
  let systemConfigurationService: Mocked<SystemConfigurationService>;
  let logger: Mocked<LoggerService>;

  beforeEach(async () => {
    formService = {
      hasControl: vi.fn(),
      getValue: vi.fn(),
      isFormArrayOfControls: vi.fn(),
    } as unknown as Mocked<FormService>;
    viewDataService = {
      hasProperty: vi.fn(),
      getValue: vi.fn(),
    } as unknown as Mocked<ViewDataService>;
    supplementalDataService = {
      getValue: vi.fn(),
    } as unknown as Mocked<SupplementalDataService>;
    systemConfigurationService = {
      getRenderType: vi.fn().mockReturnValue(RenderType.Form),
    } as unknown as Mocked<SystemConfigurationService>;
    logger = {
      error: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
      trace: vi.fn(),
    } as unknown as Mocked<LoggerService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        ConditionEvaluationService,
        { provide: FormService, useValue: formService },
        { provide: ViewDataService, useValue: viewDataService },
        { provide: SupplementalDataService, useValue: supplementalDataService },
        { provide: SystemConfigurationService, useValue: systemConfigurationService },
        { provide: LoggerService, useValue: logger },
      ],
    }).compileComponents();

    service = TestBed.inject(ConditionEvaluationService);
  });

  describe('evaluate', () => {
    it('should evaluate const true as true', () => {
      expect(service.evaluate({ const: true })).toBe(true);
    });

    it('should evaluate eq and ne with strict comparison', () => {
      formService.hasControl.mockReturnValue(true);
      formService.getValue.mockReturnValue('fullTime');

      expect(
        service.evaluate({
          propertyId: 'employmentType',
          operator: ConditionOperator.Eq,
          value: 'fullTime',
        }),
      ).toBe(true);
      expect(
        service.evaluate({
          propertyId: 'employmentType',
          operator: ConditionOperator.Ne,
          value: 'partTime',
        }),
      ).toBe(true);
    });

    it('should evaluate numeric comparisons and warn for non numbers', () => {
      formService.hasControl.mockReturnValue(true);
      formService.getValue.mockReturnValue(10);

      expect(
        service.evaluate({
          propertyId: 'hours',
          operator: ConditionOperator.Gt,
          value: 5,
        }),
      ).toBe(true);
      expect(
        service.evaluate({
          propertyId: 'hours',
          operator: ConditionOperator.Gte,
          value: 10,
        }),
      ).toBe(true);
      expect(
        service.evaluate({
          propertyId: 'hours',
          operator: ConditionOperator.Lt,
          value: 20,
        }),
      ).toBe(true);
      expect(
        service.evaluate({
          propertyId: 'hours',
          operator: ConditionOperator.Lte,
          value: 10,
        }),
      ).toBe(true);

      formService.getValue.mockReturnValue('10');
      expect(
        service.evaluate({
          propertyId: 'hours',
          operator: ConditionOperator.Gt,
          value: 5,
        }),
      ).toBe(false);
      expect(logger.warn).toHaveBeenCalled();
    });

    it('should evaluate rgx for strings and warn otherwise', () => {
      formService.hasControl.mockReturnValue(true);
      formService.getValue.mockReturnValue('abc123');

      expect(
        service.evaluate({
          propertyId: 'code',
          operator: ConditionOperator.Rgx,
          value: '^[a-z]+\\d+$',
        }),
      ).toBe(true);

      formService.getValue.mockReturnValue(123);
      expect(
        service.evaluate({
          propertyId: 'code',
          operator: ConditionOperator.Rgx,
          value: '^[a-z]+\\d+$',
        }),
      ).toBe(false);
      expect(logger.warn).toHaveBeenCalled();
    });

    it('should warn and return false for an invalid rgx pattern', () => {
      formService.hasControl.mockReturnValue(true);
      formService.getValue.mockReturnValue('abc');

      expect(
        service.evaluate({
          propertyId: 'code',
          operator: ConditionOperator.Rgx,
          value: '(',
        }),
      ).toBe(false);
      expect(logger.warn).toHaveBeenCalledWith(
        'Operator "rgx" received an invalid pattern "(" for property "code".',
        undefined,
      );
    });

    it('should evaluate in and nin against a form array of controls', () => {
      formService.hasControl.mockReturnValue(true);
      formService.isFormArrayOfControls.mockReturnValue(true);
      formService.getValue.mockReturnValue(['a', 'b']);

      expect(
        service.evaluate({
          propertyId: 'tags',
          operator: ConditionOperator.In,
          value: 'a',
        }),
      ).toBe(true);
      expect(
        service.evaluate({
          propertyId: 'tags',
          operator: ConditionOperator.In,
          value: ['c', 'b'],
        }),
      ).toBe(true);
      expect(
        service.evaluate({
          propertyId: 'tags',
          operator: ConditionOperator.Nin,
          value: 'c',
        }),
      ).toBe(true);
    });

    it('should warn and return false for unsupported in targets', () => {
      formService.hasControl.mockReturnValue(true);
      formService.isFormArrayOfControls.mockReturnValue(false);
      formService.getValue.mockReturnValue('a');

      expect(
        service.evaluate({
          propertyId: 'name',
          operator: ConditionOperator.In,
          value: 'a',
        }),
      ).toBe(false);
      expect(logger.warn).toHaveBeenCalled();
    });

    it('should resolve supplemental data when the form property is missing', () => {
      formService.hasControl.mockReturnValue(false);
      supplementalDataService.getValue.mockReturnValue('admin');

      expect(
        service.evaluate({
          propertyId: 'userRole',
          operator: ConditionOperator.Eq,
          value: 'admin',
        }),
      ).toBe(true);
    });

    it('should warn and return false when a property cannot be resolved', () => {
      formService.hasControl.mockReturnValue(false);
      supplementalDataService.getValue.mockReturnValue(undefined);

      expect(
        service.evaluate({
          propertyId: 'missing',
          operator: ConditionOperator.Eq,
          value: true,
        }),
      ).toBe(false);
      expect(logger.warn).toHaveBeenCalledWith(
        'Unable to resolve property "missing" for condition evaluation.',
        undefined,
      );
    });

    it('should evaluate compound conditions', () => {
      formService.hasControl.mockReturnValue(true);
      formService.getValue.mockReturnValue(true);

      expect(
        service.evaluate({
          allOf: [
            { propertyId: 'newsletter', operator: ConditionOperator.Eq, value: true },
            { const: true },
          ],
        }),
      ).toBe(true);
      expect(
        service.evaluate({
          anyOf: [
            { propertyId: 'newsletter', operator: ConditionOperator.Eq, value: false },
            { const: true },
          ],
        }),
      ).toBe(true);
      expect(
        service.evaluate({
          not: { propertyId: 'newsletter', operator: ConditionOperator.Eq, value: false },
        }),
      ).toBe(true);
    });

    it('should resolve view data properties when rendering a view', () => {
      systemConfigurationService.getRenderType.mockReturnValue(RenderType.View);
      viewDataService.hasProperty.mockReturnValue(true);
      viewDataService.getValue.mockReturnValue('partTime');

      expect(
        service.evaluate({
          propertyId: 'employmentType',
          operator: ConditionOperator.Eq,
          value: 'partTime',
        }),
      ).toBe(true);
    });

    it('should prefer property overrides over live form values', () => {
      formService.hasControl.mockReturnValue(true);
      formService.getValue.mockReturnValue('fullTime');

      expect(
        service.evaluate(
          {
            propertyId: 'employmentType',
            operator: ConditionOperator.Eq,
            value: 'partTime',
          },
          'corr-1',
          { employmentType: 'partTime' },
        ),
      ).toBe(true);
      expect(formService.getValue).not.toHaveBeenCalled();
    });
  });
});
