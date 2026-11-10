import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { JsonSchemaType } from '../../models';
import { FormService } from './form-service';

describe('FormServiceTests', () => {
  let service: FormService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [FormService],
    }).compileComponents();

    service = TestBed.inject(FormService);
  });

  describe('normalize', () => {
    it('should keep a schema that already defines its members', () => {
      const schema = {
        type: JsonSchemaType.Object,
        title: 'Person',
        properties: {
          name: { type: JsonSchemaType.String, title: 'Name' },
        },
        required: ['name'],
      };

      const normalized = service.normalize(schema);

      expect(normalized).toEqual(schema);
    });

    it('should default a missing type to object', () => {
      const normalized = service.normalize({ title: 'Person' });

      expect(normalized.type).toBe(JsonSchemaType.Object);
      expect(normalized.title).toBe('Person');
    });

    it('should default missing properties and required lists', () => {
      const normalized = service.normalize({ type: JsonSchemaType.Object });

      expect(normalized.properties).toEqual({});
      expect(normalized.required).toEqual([]);
    });
  });
});
