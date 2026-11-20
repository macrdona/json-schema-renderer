import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { ElementRegistryKind } from '../../../domain/constants';
import { ElementType, JsonSchema, JsonSchemaType, LayoutElement } from '../../../domain/models';
import { SchemaApi, SystemConfigurationApi } from '../../../domain/services';
import { AbstractCustomLayout } from './abstract-custom-layout';

@Component({
  selector: 'test-custom-layout',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestCustomLayout extends AbstractCustomLayout {
  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      columns: { type: JsonSchemaType.Number },
    },
  };
}

describe('AbstractCustomLayoutTests', () => {
  let fixture: ComponentFixture<TestCustomLayout>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;

  const buildElement = (overrides: Partial<LayoutElement> = {}): LayoutElement => ({
    elementType: ElementType.Layout,
    layoutSelector: 'column-layout',
    elements: [],
    ...overrides,
  });

  beforeEach(async () => {
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;

    await TestBed.configureTestingModule({
      imports: [TestCustomLayout],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestCustomLayout);
  });

  it('should validate element options when options are present', () => {
    const options = { columns: 2 };
    fixture.componentRef.setInput(
      'uiElement',
      buildElement({ layoutSelector: 'column-layout', options }),
    );

    fixture.detectChanges();

    expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
      ElementRegistryKind.Layout,
      'column-layout',
      fixture.componentInstance.optionsSchema,
      options,
    );
  });

  test.each([
    { label: 'undefined', options: undefined },
    { label: 'null', options: null },
    { label: 'empty', options: {} },
  ])('should skip options validation when options are $label', ({ options }) => {
    fixture.componentRef.setInput(
      'uiElement',
      buildElement({ options: options as Record<string, unknown> | undefined }),
    );

    fixture.detectChanges();

    expect(schemaApi.validateElementOptions).not.toHaveBeenCalled();
  });

  it('should revalidate when the element changes', () => {
    fixture.componentRef.setInput('uiElement', buildElement({ options: { columns: 1 } }));
    fixture.detectChanges();

    fixture.componentRef.setInput('uiElement', buildElement({ options: { columns: 3 } }));
    fixture.detectChanges();

    expect(schemaApi.validateElementOptions).toHaveBeenCalledTimes(2);
    expect(schemaApi.validateElementOptions).toHaveBeenLastCalledWith(
      ElementRegistryKind.Layout,
      'column-layout',
      fixture.componentInstance.optionsSchema,
      { columns: 3 },
    );
  });
});
