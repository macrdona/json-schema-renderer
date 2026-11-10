import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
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
    title: 'Person',
    properties: {
      name: { type: JsonSchemaType.String, title: 'Name' },
    },
    required: ['name'],
  };

  beforeEach(async () => {
    formService = {
      normalize: vi.fn(),
    } as unknown as Mocked<FormService>;
    formService.normalize.mockReturnValue(schema);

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

  describe('normalizedSchema', () => {
    it('should delegate schema normalization to FormService', () => {
      const normalized: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {},
        required: [],
      };
      formService.normalize.mockReturnValue(normalized);

      fixture.componentRef.setInput('schema', { title: 'Person' });
      fixture.detectChanges();

      expect(formService.normalize).toHaveBeenCalledWith({ title: 'Person' });
      expect(component.normalizedSchema()).toEqual(normalized);
    });
  });
});
