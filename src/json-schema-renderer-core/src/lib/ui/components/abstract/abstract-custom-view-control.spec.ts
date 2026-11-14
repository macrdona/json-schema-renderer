import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { ElementType, JsonSchema, JsonSchemaType } from '../../../domain/models';
import { ControlReadyService, SchemaService, ViewDataApi } from '../../../domain/services';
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
}

describe('AbstractCustomViewControlTests', () => {
  let fixture: ComponentFixture<TestCustomViewControl>;
  let viewDataApi: Mocked<ViewDataApi>;
  let schemaService: Mocked<SchemaService>;
  let controlReadyService: Mocked<ControlReadyService>;

  beforeEach(async () => {
    viewDataApi = {
      getValue: vi.fn(),
    } as unknown as Mocked<ViewDataApi>;
    schemaService = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaService>;
    controlReadyService = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyService>;

    await TestBed.configureTestingModule({
      imports: [TestCustomViewControl],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: ViewDataApi, useValue: viewDataApi },
        { provide: SchemaService, useValue: schemaService },
        { provide: ControlReadyService, useValue: controlReadyService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestCustomViewControl);
  });

  describe('viewDataApi', () => {
    it('should expose the view data api', () => {
      fixture.componentRef.setInput('uiElement', {
        elementType: ElementType.Control,
        controlId: 'name',
        controlSelector: 'read-only-card',
        options: { label: 'Name' },
      });

      fixture.detectChanges();

      expect(fixture.componentInstance.viewDataApi).toBe(viewDataApi);
      expect(schemaService.validateElementOptions).toHaveBeenCalled();
      expect(controlReadyService.markReady).toHaveBeenCalledWith('name');
    });
  });
});
