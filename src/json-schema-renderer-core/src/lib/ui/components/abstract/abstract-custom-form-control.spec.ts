import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import {
  ElementType,
  JsonSchema,
  JsonSchemaRendererError,
  JsonSchemaType,
} from '../../../domain/models';
import { ControlReadyService, FormDataApi, SchemaService } from '../../../domain/services';
import { AbstractCustomFormControl } from './abstract-custom-form-control';

@Component({
  selector: 'test-custom-form-control',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestCustomFormControl extends AbstractCustomFormControl {
  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      label: { type: JsonSchemaType.String },
    },
  };
}

describe('AbstractCustomFormControlTests', () => {
  let fixture: ComponentFixture<TestCustomFormControl>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaService: Mocked<SchemaService>;
  let controlReadyService: Mocked<ControlReadyService>;

  beforeEach(async () => {
    formDataApi = {
      hasControl: vi.fn().mockReturnValue(true),
    } as unknown as Mocked<FormDataApi>;
    schemaService = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaService>;
    controlReadyService = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyService>;

    await TestBed.configureTestingModule({
      imports: [TestCustomFormControl],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FormDataApi, useValue: formDataApi },
        { provide: SchemaService, useValue: schemaService },
        { provide: ControlReadyService, useValue: controlReadyService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestCustomFormControl);
  });

  describe('formDataApi', () => {
    it('should expose the form data api and accept a control that exists', () => {
      fixture.componentRef.setInput('uiElement', {
        elementType: ElementType.Control,
        controlId: 'name',
        controlSelector: 'text-input',
        options: { label: 'Name' },
      });

      fixture.detectChanges();

      expect(fixture.componentInstance.formDataApi).toBe(formDataApi);
      expect(formDataApi.hasControl).toHaveBeenCalledWith('name');
      expect(schemaService.validateElementOptions).toHaveBeenCalled();
    });

    it('should throw when the control id is not a form control or form array', () => {
      formDataApi.hasControl.mockReturnValue(false);
      fixture.componentRef.setInput('uiElement', {
        elementType: ElementType.Control,
        controlId: 'profile',
        controlSelector: 'text-input',
      });

      expect(() => fixture.detectChanges()).toThrow(
        new JsonSchemaRendererError(
          'Control id "profile" was not found as a form control or form array.',
        ),
      );
      expect(formDataApi.hasControl).toHaveBeenCalledWith('profile');
    });
  });
});
