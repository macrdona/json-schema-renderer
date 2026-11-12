import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, Validators } from '@angular/forms';
import { JsonSchemaType } from '../../models';
import { FormService } from './form-service';

describe('FormServiceTests', () => {
  let service: FormService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [FormService],
    }).compileComponents();

    service = TestBed.inject(FormService);
  });

  describe('buildForm', () => {
    it('should create an empty form when the schema has no properties', () => {
      const form = service.buildForm({});

      expect(Object.keys(form.controls)).toEqual([]);
    });

    it('should create a control for each property', () => {
      const form = service.buildForm({
        type: JsonSchemaType.Object,
        properties: {
          name: { type: JsonSchemaType.String },
          age: { type: JsonSchemaType.Number },
        },
      });

      expect(Object.keys(form.controls)).toEqual(['name', 'age']);
    });

    it('should require fields listed in the schema', () => {
      const form = service.buildForm({
        properties: { name: { type: JsonSchemaType.String } },
        required: ['name'],
      });

      expect(form.get('name')?.hasValidator(Validators.required)).toBe(true);
    });

    it('should leave optional fields without a required validator', () => {
      const form = service.buildForm({
        properties: { name: { type: JsonSchemaType.String } },
      });

      expect(form.get('name')?.hasValidator(Validators.required)).toBe(false);
    });
  });

  describe('fields', () => {
    it('should return no fields when the schema has no properties', () => {
      const fields = service.fields({});

      expect(fields).toEqual([]);
    });

    test.each([
      { title: 'First name', expected: 'First name' },
      { title: undefined, expected: 'firstName' },
    ])('should use $expected as the label', ({ title, expected }) => {
      const fields = service.fields({
        properties: {
          firstName: { type: JsonSchemaType.String, title },
        },
      });

      expect(fields).toEqual([{ name: 'firstName', label: expected }]);
    });
  });
});
