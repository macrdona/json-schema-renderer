import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { ElementRegistryKind } from '../../../domain/constants';
import { ContentElement, ElementType, JsonSchema, JsonSchemaType } from '../../../domain/models';
import { SchemaApi, SystemConfigurationApi } from '../../../domain/services';
import { AbstractCustomContent } from './abstract-custom-content';

@Component({
  selector: 'test-custom-content',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestCustomContent extends AbstractCustomContent {
  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      text: { type: JsonSchemaType.String },
    },
  };
}

describe('AbstractCustomContentTests', () => {
  let fixture: ComponentFixture<TestCustomContent>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;

  const buildElement = (overrides: Partial<ContentElement> = {}): ContentElement => ({
    elementType: ElementType.Content,
    contentSelector: 'rich-text',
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
      imports: [TestCustomContent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestCustomContent);
  });

  it('should validate element options when options are present', () => {
    const options = { text: 'Hello' };
    fixture.componentRef.setInput(
      'uiElement',
      buildElement({ contentSelector: 'rich-text', options }),
    );

    fixture.detectChanges();

    expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
      ElementRegistryKind.Content,
      'rich-text',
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
        ElementRegistryKind.Content,
        'rich-text',
        fixture.componentInstance.optionsSchema,
        {},
      );
    },
  );

  it('should revalidate when the element changes', () => {
    fixture.componentRef.setInput('uiElement', buildElement({ options: { text: 'One' } }));
    fixture.detectChanges();

    fixture.componentRef.setInput('uiElement', buildElement({ options: { text: 'Two' } }));
    fixture.detectChanges();

    expect(schemaApi.validateElementOptions).toHaveBeenCalledTimes(2);
    expect(schemaApi.validateElementOptions).toHaveBeenLastCalledWith(
      ElementRegistryKind.Content,
      'rich-text',
      fixture.componentInstance.optionsSchema,
      { text: 'Two' },
    );
  });
});
