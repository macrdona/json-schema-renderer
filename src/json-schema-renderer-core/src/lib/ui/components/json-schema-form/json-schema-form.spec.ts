import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder, FormControl } from '@angular/forms';
import { type Mocked, vi } from 'vitest';
import { JsonSchema, JsonSchemaType } from '../../../domain/models';
import { FormService } from '../../../domain/services';
import { JsonSchemaForm } from './json-schema-form';

describe('JsonSchemaFormTests', () => {
  let component: JsonSchemaForm;
  let fixture: ComponentFixture<JsonSchemaForm>;
  let formService: Mocked<FormService>;

  const schema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {},
  };

  beforeEach(async () => {
    formService = {
      buildForm: vi.fn(),
      fields: vi.fn(),
    } as unknown as Mocked<FormService>;
    formService.buildForm.mockReturnValue(new FormBuilder().group({}));
    formService.fields.mockReturnValue([]);

    await TestBed.configureTestingModule({
      imports: [JsonSchemaForm],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(JsonSchemaForm, {
        set: {
          providers: [{ provide: FormService, useValue: formService }],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(JsonSchemaForm);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('schema', schema);
    fixture.detectChanges();
  });

  describe('form', () => {
    it('should delegate form creation to FormService', () => {
      const nextSchema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          name: { type: JsonSchemaType.String, title: 'Name' },
        },
      };
      const form = new FormBuilder().group({
        name: new FormControl(''),
      });
      formService.buildForm.mockReturnValue(form);
      formService.fields.mockReturnValue([{ name: 'name', label: 'Name' }]);

      fixture.componentRef.setInput('schema', nextSchema);
      fixture.detectChanges();

      expect(formService.buildForm).toHaveBeenCalledWith(nextSchema);
      expect(component.form()).toBe(form);
    });
  });

  describe('fields', () => {
    it('should render a label and input for each field', () => {
      const nextSchema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          name: { type: JsonSchemaType.String, title: 'Name' },
        },
      };
      const form = new FormBuilder().group({
        name: new FormControl(''),
      });
      formService.buildForm.mockReturnValue(form);
      formService.fields.mockReturnValue([{ name: 'name', label: 'Name' }]);

      fixture.componentRef.setInput('schema', nextSchema);
      fixture.detectChanges();

      const label: HTMLLabelElement | null = fixture.nativeElement.querySelector('label');
      const input: HTMLInputElement | null = fixture.nativeElement.querySelector('input');

      expect(formService.fields).toHaveBeenCalledWith(nextSchema);
      expect(label?.textContent).toBe('Name');
      expect(label?.htmlFor).toBe('name');
      expect(input?.id).toBe('name');
    });
  });
});
