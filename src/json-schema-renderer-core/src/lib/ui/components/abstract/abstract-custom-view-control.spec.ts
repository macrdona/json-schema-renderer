import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { ElementRegistryKind } from '../../../domain/constants';
import { ControlElement, ElementType, JsonSchema, JsonSchemaType } from '../../../domain/models';
import {
  ControlReadyApi,
  SchemaApi,
  SystemConfigurationApi,
  ViewDataApi,
} from '../../../domain/services';
import { AbstractCustomViewControl } from './abstract-custom-view-control';

@Component({
  selector: 'test-custom-view-control',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestCustomViewControl extends AbstractCustomViewControl {
  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      label: { type: JsonSchemaType.String },
    },
  };

  readonly exposedViewDataApi = this.viewDataApi;
}

describe('AbstractCustomViewControlTests', () => {
  let fixture: ComponentFixture<TestCustomViewControl>;
  let viewDataApi: Mocked<ViewDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;

  const buildElement = (overrides: Partial<ControlElement> = {}): ControlElement => ({
    elementType: ElementType.Control,
    controlId: 'name',
    controlSelector: 'read-only-card',
    ...overrides,
  });

  beforeEach(async () => {
    viewDataApi = {
      getValue: vi.fn(),
    } as unknown as Mocked<ViewDataApi>;
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    controlReadyApi = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;

    await TestBed.configureTestingModule({
      imports: [TestCustomViewControl],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: ViewDataApi, useValue: viewDataApi },
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: controlReadyApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestCustomViewControl);
  });

  describe('ngAfterViewInit', () => {
    it('should mark the control ready', () => {
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));

      fixture.detectChanges();

      expect(controlReadyApi.markReady).toHaveBeenCalledWith('name');
    });

    it('should expose the view data api', () => {
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();

      expect(fixture.componentInstance.exposedViewDataApi).toBe(viewDataApi);
    });

    it('should validate element options when options are present', () => {
      const options = { label: 'Name' };
      fixture.componentRef.setInput(
        'uiElement',
        buildElement({ controlSelector: 'read-only-card', options }),
      );

      fixture.detectChanges();

      expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
        ElementRegistryKind.ViewControl,
        'read-only-card',
        fixture.componentInstance.optionsSchema,
        options,
      );
    });

    test.each([
      { label: 'undefined', options: undefined },
      { label: 'null', options: null },
      { label: 'empty', options: {} },
    ])(
      'should validate element options as an empty object when options are $label',
      ({ options }) => {
        fixture.componentRef.setInput(
          'uiElement',
          buildElement({ options: options as Record<string, unknown> | undefined }),
        );

        fixture.detectChanges();

        expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
          ElementRegistryKind.ViewControl,
          'read-only-card',
          fixture.componentInstance.optionsSchema,
          {},
        );
      },
    );
  });
});
