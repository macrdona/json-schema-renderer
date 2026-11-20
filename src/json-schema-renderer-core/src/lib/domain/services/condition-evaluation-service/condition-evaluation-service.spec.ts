import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { ConditionOperator } from '../../constants';
import { JsonSchemaRendererError, RenderType } from '../../models';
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
      expect(
        service.evaluate({
          propertyId: 'tags',
          operator: ConditionOperator.In,
          value: ['a', 'c'],
        }),
      ).toBe(true);
      expect(
        service.evaluate({
          propertyId: 'tags',
          operator: ConditionOperator.Nin,
          value: ['a', 'c'],
        }),
      ).toBe(false);
    });

    it('should evaluate in and nin against a disabled form array without throwing', () => {
      formService.hasControl.mockReturnValue(true);
      formService.isFormArrayOfControls.mockReturnValue(true);
      formService.getValue.mockReturnValue([]);

      expect(
        service.evaluate({
          propertyId: 'tags',
          operator: ConditionOperator.In,
          value: 'a',
        }),
      ).toBe(false);
      expect(
        service.evaluate({
          propertyId: 'tags',
          operator: ConditionOperator.Nin,
          value: 'a',
        }),
      ).toBe(true);
    });

    it('should warn and return false when in receives a null form array value', () => {
      formService.hasControl.mockReturnValue(true);
      formService.isFormArrayOfControls.mockReturnValue(true);
      formService.getValue.mockReturnValue(null);

      expect(
        service.evaluate({
          propertyId: 'tags',
          operator: ConditionOperator.In,
          value: 'a',
        }),
      ).toBe(false);
      expect(logger.warn).toHaveBeenCalledWith(
        'Operator in/nin is only supported for a form array of form controls at "tags".',
        undefined,
      );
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

    test.each([
      { operator: ConditionOperator.Eq, actual: 'a', expected: 'b' },
      { operator: ConditionOperator.Eq, actual: 1, expected: '1' },
      { operator: ConditionOperator.Eq, actual: null, expected: undefined },
      { operator: ConditionOperator.Ne, actual: 'a', expected: 'a' },
      { operator: ConditionOperator.Ne, actual: 0, expected: 0 },
      { operator: ConditionOperator.Gt, actual: 5, expected: 5 },
      { operator: ConditionOperator.Gt, actual: 4, expected: 5 },
      { operator: ConditionOperator.Gte, actual: 4, expected: 5 },
      { operator: ConditionOperator.Lt, actual: 5, expected: 5 },
      { operator: ConditionOperator.Lt, actual: 6, expected: 5 },
      { operator: ConditionOperator.Lte, actual: 6, expected: 5 },
    ])(
      'should return false for $operator when actual is $actual and expected is $expected',
      ({ operator, actual, expected }) => {
        formService.hasControl.mockReturnValue(true);
        formService.getValue.mockReturnValue(actual);

        const result = service.evaluate({ propertyId: 'field', operator, value: expected });

        expect(result).toBe(false);
        expect(logger.warn).not.toHaveBeenCalled();
      },
    );

    test.each([
      { operator: ConditionOperator.Gte, actual: 5, expected: 5 },
      { operator: ConditionOperator.Lte, actual: 5, expected: 5 },
      { operator: ConditionOperator.Gt, actual: 6, expected: 5 },
      { operator: ConditionOperator.Lt, actual: 4, expected: 5 },
      { operator: ConditionOperator.Gt, actual: 0, expected: -1 },
    ])(
      'should return true for $operator on the boundary when actual is $actual and expected is $expected',
      ({ operator, actual, expected }) => {
        formService.hasControl.mockReturnValue(true);
        formService.getValue.mockReturnValue(actual);

        const result = service.evaluate({ propertyId: 'field', operator, value: expected });

        expect(result).toBe(true);
      },
    );

    test.each([
      { operator: ConditionOperator.Gt, actual: 5, expected: '4' },
      { operator: ConditionOperator.Gte, actual: '5', expected: 5 },
      { operator: ConditionOperator.Lt, actual: null, expected: 5 },
      { operator: ConditionOperator.Lte, actual: 5, expected: undefined },
    ])(
      'should warn and return false for $operator with non-number operands',
      ({ operator, actual, expected }) => {
        formService.hasControl.mockReturnValue(true);
        formService.getValue.mockReturnValue(actual);

        const result = service.evaluate({ propertyId: 'field', operator, value: expected });

        expect(result).toBe(false);
        expect(logger.warn).toHaveBeenCalledWith(
          `Operator "${operator}" only supports number values for property "field".`,
          undefined,
        );
      },
    );

    test.each([
      { operator: ConditionOperator.In, value: 'z' },
      { operator: ConditionOperator.In, value: ['x', 'y'] },
      { operator: ConditionOperator.Nin, value: 'a' },
      { operator: ConditionOperator.Nin, value: ['a', 'b'] },
    ])(
      'should evaluate $operator to false for candidates $value against a form array',
      ({ operator, value }) => {
        formService.hasControl.mockReturnValue(true);
        formService.isFormArrayOfControls.mockReturnValue(true);
        formService.getValue.mockReturnValue(['a', 'b']);

        const result = service.evaluate({ propertyId: 'tags', operator, value });

        expect(result).toBe(false);
        expect(logger.warn).not.toHaveBeenCalled();
      },
    );

    test.each([
      { operator: ConditionOperator.In, value: [] as unknown[] },
      { operator: ConditionOperator.Nin, value: [] as unknown[] },
      { operator: ConditionOperator.In, value: [{ a: 1 }] },
      { operator: ConditionOperator.Nin, value: [['nested']] },
      { operator: ConditionOperator.In, value: { a: 1 } },
      { operator: ConditionOperator.Nin, value: ['a', { a: 1 }] },
      { operator: ConditionOperator.In, value: undefined },
    ])(
      'should warn and return false for $operator with unsupported candidates $value',
      ({ operator, value }) => {
        formService.hasControl.mockReturnValue(true);
        formService.isFormArrayOfControls.mockReturnValue(true);
        formService.getValue.mockReturnValue(['a', 'b']);

        const result = service.evaluate({ propertyId: 'tags', operator, value });

        expect(result).toBe(false);
        expect(logger.warn).toHaveBeenCalledWith(
          'Operator in/nin is only supported for a form array of form controls at "tags".',
          undefined,
        );
      },
    );

    test.each([
      { operator: ConditionOperator.In, actual: ['a', 'b'], value: 'a', expected: true },
      { operator: ConditionOperator.In, actual: ['a', 'b'], value: 'z', expected: false },
      { operator: ConditionOperator.Nin, actual: ['a', 'b'], value: 'z', expected: true },
    ])(
      'should evaluate $operator against a primitive array when viewing',
      ({ operator, actual, value, expected }) => {
        systemConfigurationService.getRenderType.mockReturnValue(RenderType.View);
        viewDataService.hasProperty.mockReturnValue(true);
        viewDataService.getValue.mockReturnValue(actual);

        const result = service.evaluate({ propertyId: 'tags', operator, value });

        expect(result).toBe(expected);
        expect(formService.isFormArrayOfControls).not.toHaveBeenCalled();
      },
    );

    test.each([{ actual: 'scalar' }, { actual: [{ a: 1 }] }, { actual: undefined }])(
      'should warn for in when viewing a non-primitive-array value $actual',
      ({ actual }) => {
        systemConfigurationService.getRenderType.mockReturnValue(RenderType.View);
        viewDataService.hasProperty.mockReturnValue(true);
        viewDataService.getValue.mockReturnValue(actual);

        const result = service.evaluate({
          propertyId: 'tags',
          operator: ConditionOperator.In,
          value: 'a',
        });

        expect(result).toBe(false);
        expect(logger.warn).toHaveBeenCalledWith(
          'Operator in/nin is only supported for a form array of form controls at "tags".',
          undefined,
        );
      },
    );

    it('should return true for allOf with no entries', () => {
      const result = service.evaluate({ allOf: [] });

      expect(result).toBe(true);
    });

    it('should return false for anyOf with no entries', () => {
      const result = service.evaluate({ anyOf: [] });

      expect(result).toBe(false);
    });

    it('should return false for allOf when one entry is false', () => {
      const result = service.evaluate({
        allOf: [{ const: true }, { not: { const: true } }],
      });

      expect(result).toBe(false);
    });

    it('should return false for not applied to a true condition', () => {
      const result = service.evaluate({ not: { const: true } });

      expect(result).toBe(false);
    });

    it('should return false for a const that is not true', () => {
      const result = service.evaluate({ const: false } as unknown as { const: true });

      expect(result).toBe(false);
    });

    it('should return false for an unknown operator', () => {
      formService.hasControl.mockReturnValue(true);
      formService.getValue.mockReturnValue('a');

      const result = service.evaluate({
        propertyId: 'field',
        operator: 'unknown' as ConditionOperator,
        value: 'a',
      });

      expect(result).toBe(false);
      expect(logger.warn).not.toHaveBeenCalled();
    });

    test.each([
      { condition: {} },
      { condition: { propertyId: 'field' } },
      { condition: { propertyId: 'field', operator: ConditionOperator.Eq } },
      { condition: { operator: ConditionOperator.Eq, value: 1 } },
    ])('should throw for the unrecognized condition shape $condition', ({ condition }) => {
      const act = (): boolean =>
        service.evaluate(condition as unknown as Parameters<typeof service.evaluate>[0]);

      expect(act).toThrow(
        new JsonSchemaRendererError('Unable to evaluate an unrecognized condition shape.'),
      );
      expect(logger.error).toHaveBeenCalledWith(
        'Unable to evaluate an unrecognized condition shape.',
      );
    });

    it('should prefer the form value over supplemental data when rendering a form', () => {
      systemConfigurationService.getRenderType.mockReturnValue(RenderType.Form);
      formService.hasControl.mockReturnValue(true);
      formService.getValue.mockReturnValue('fromForm');
      supplementalDataService.getValue.mockReturnValue('fromSupplemental');

      const result = service.evaluate({
        propertyId: 'field',
        operator: ConditionOperator.Eq,
        value: 'fromForm',
      });

      expect(result).toBe(true);
      expect(supplementalDataService.getValue).not.toHaveBeenCalled();
    });

    it('should fall back to supplemental data when the form has no control', () => {
      systemConfigurationService.getRenderType.mockReturnValue(RenderType.Form);
      formService.hasControl.mockReturnValue(false);
      supplementalDataService.getValue.mockReturnValue('fromSupplemental');

      const result = service.evaluate({
        propertyId: 'field',
        operator: ConditionOperator.Eq,
        value: 'fromSupplemental',
      });

      expect(result).toBe(true);
      expect(formService.getValue).not.toHaveBeenCalled();
    });

    it('should never use view data when rendering a form', () => {
      systemConfigurationService.getRenderType.mockReturnValue(RenderType.Form);
      formService.hasControl.mockReturnValue(false);
      viewDataService.hasProperty.mockReturnValue(true);
      viewDataService.getValue.mockReturnValue('fromView');
      supplementalDataService.getValue.mockReturnValue(undefined);

      const result = service.evaluate({
        propertyId: 'field',
        operator: ConditionOperator.Eq,
        value: 'fromView',
      });

      expect(result).toBe(false);
      expect(viewDataService.hasProperty).not.toHaveBeenCalled();
      expect(viewDataService.getValue).not.toHaveBeenCalled();
    });

    it('should prefer view data over supplemental data when rendering a view', () => {
      systemConfigurationService.getRenderType.mockReturnValue(RenderType.View);
      viewDataService.hasProperty.mockReturnValue(true);
      viewDataService.getValue.mockReturnValue('fromView');
      supplementalDataService.getValue.mockReturnValue('fromSupplemental');

      const result = service.evaluate({
        propertyId: 'field',
        operator: ConditionOperator.Eq,
        value: 'fromView',
      });

      expect(result).toBe(true);
      expect(supplementalDataService.getValue).not.toHaveBeenCalled();
    });

    it('should fall back to supplemental data when the view has no property', () => {
      systemConfigurationService.getRenderType.mockReturnValue(RenderType.View);
      viewDataService.hasProperty.mockReturnValue(false);
      supplementalDataService.getValue.mockReturnValue('fromSupplemental');

      const result = service.evaluate({
        propertyId: 'field',
        operator: ConditionOperator.Eq,
        value: 'fromSupplemental',
      });

      expect(result).toBe(true);
      expect(viewDataService.getValue).not.toHaveBeenCalled();
    });

    it('should never use the form service when rendering a view', () => {
      systemConfigurationService.getRenderType.mockReturnValue(RenderType.View);
      formService.hasControl.mockReturnValue(true);
      formService.getValue.mockReturnValue('fromForm');
      viewDataService.hasProperty.mockReturnValue(false);
      supplementalDataService.getValue.mockReturnValue(undefined);

      const result = service.evaluate({
        propertyId: 'field',
        operator: ConditionOperator.Eq,
        value: 'fromForm',
      });

      expect(result).toBe(false);
      expect(formService.hasControl).not.toHaveBeenCalled();
      expect(formService.getValue).not.toHaveBeenCalled();
    });

    it('should match a null property override as a found value', () => {
      supplementalDataService.getValue.mockReturnValue(undefined);

      const result = service.evaluate(
        { propertyId: 'field', operator: ConditionOperator.Eq, value: null },
        undefined,
        { field: null },
      );

      expect(result).toBe(true);
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('should forward the correlation id when a property cannot be resolved', () => {
      formService.hasControl.mockReturnValue(false);
      supplementalDataService.getValue.mockReturnValue(undefined);

      service.evaluate(
        { propertyId: 'missing', operator: ConditionOperator.Eq, value: 1 },
        'corr-unresolved',
      );

      expect(logger.warn).toHaveBeenCalledWith(
        'Unable to resolve property "missing" for condition evaluation.',
        'corr-unresolved',
      );
    });

    it('should forward the correlation id when a numeric comparison warns', () => {
      formService.hasControl.mockReturnValue(true);
      formService.getValue.mockReturnValue('text');

      service.evaluate(
        { propertyId: 'field', operator: ConditionOperator.Gt, value: 1 },
        'corr-numeric',
      );

      expect(logger.warn).toHaveBeenCalledWith(
        'Operator "gt" only supports number values for property "field".',
        'corr-numeric',
      );
    });

    it('should forward the correlation id when rgx receives non-string values', () => {
      formService.hasControl.mockReturnValue(true);
      formService.getValue.mockReturnValue(1);

      service.evaluate(
        { propertyId: 'field', operator: ConditionOperator.Rgx, value: 'a' },
        'corr-rgx',
      );

      expect(logger.warn).toHaveBeenCalledWith(
        'Operator "rgx" only supports string values for property "field".',
        'corr-rgx',
      );
    });

    it('should forward the correlation id when rgx receives an invalid pattern', () => {
      formService.hasControl.mockReturnValue(true);
      formService.getValue.mockReturnValue('abc');

      service.evaluate(
        { propertyId: 'field', operator: ConditionOperator.Rgx, value: '(' },
        'corr-invalid-rgx',
      );

      expect(logger.warn).toHaveBeenCalledWith(
        'Operator "rgx" received an invalid pattern "(" for property "field".',
        'corr-invalid-rgx',
      );
    });

    it('should forward the correlation id when in targets are unsupported', () => {
      formService.hasControl.mockReturnValue(true);
      formService.isFormArrayOfControls.mockReturnValue(false);
      formService.getValue.mockReturnValue('a');

      service.evaluate(
        { propertyId: 'field', operator: ConditionOperator.In, value: 'a' },
        'corr-in',
      );

      expect(logger.warn).toHaveBeenCalledWith(
        'Operator in/nin is only supported for a form array of form controls at "field".',
        'corr-in',
      );
    });

    it('should forward the correlation id when in candidates are unsupported', () => {
      formService.hasControl.mockReturnValue(true);
      formService.isFormArrayOfControls.mockReturnValue(true);
      formService.getValue.mockReturnValue(['a']);

      service.evaluate(
        { propertyId: 'field', operator: ConditionOperator.Nin, value: [] },
        'corr-nin',
      );

      expect(logger.warn).toHaveBeenCalledWith(
        'Operator in/nin is only supported for a form array of form controls at "field".',
        'corr-nin',
      );
    });

    it('should forward the correlation id through compound conditions', () => {
      formService.hasControl.mockReturnValue(false);
      supplementalDataService.getValue.mockReturnValue(undefined);

      service.evaluate(
        {
          allOf: [{ propertyId: 'missing', operator: ConditionOperator.Eq, value: 1 }],
        },
        'corr-compound',
      );

      expect(logger.warn).toHaveBeenCalledWith(
        'Unable to resolve property "missing" for condition evaluation.',
        'corr-compound',
      );
    });
  });
});
