import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ElementType,
  FormDefinition,
  JsonSchemaForm,
  JsonSchemaType,
  JsonSchemaView,
  LogLevel,
  SystemConfiguration,
  UiSchema,
  ViewDefinition,
} from '@macrdona/json-schema-renderer-core';
import { provideJsonSchemaRendererKit } from '../provide-json-schema-renderer-kit';

const systemConfiguration: Partial<SystemConfiguration> = {
  languageCode: 'en',
  logLevel: LogLevel.Warn,
};

const jsonSchema = {
  type: JsonSchemaType.Object,
  properties: {
    field: { type: JsonSchemaType.String },
    name: { type: JsonSchemaType.String },
    agree: { type: JsonSchemaType.Boolean },
    plan: { type: JsonSchemaType.String },
    topics: { type: JsonSchemaType.Array, items: { type: JsonSchemaType.String } },
    country: { type: JsonSchemaType.String },
    items: {
      type: JsonSchemaType.Array,
      items: {
        type: JsonSchemaType.Object,
        properties: {
          item: { type: JsonSchemaType.String },
        },
      },
    },
  },
} as const;

function column(elements: UiSchema[]): UiSchema {
  return { elementType: ElementType.Layout, layoutSelector: 'column-layout', elements };
}

function content(contentSelector: string, options?: Record<string, unknown>): UiSchema {
  return { elementType: ElementType.Content, contentSelector, options };
}

function control(
  controlSelector: string,
  controlId: string,
  options?: Record<string, unknown>,
): UiSchema {
  return { elementType: ElementType.Control, controlId, controlSelector, options };
}

@Component({
  selector: 'jsr-form-host',
  imports: [JsonSchemaForm],
  templateUrl: './form-host.html',
  changeDetection: ChangeDetectionStrategy.Default,
})
class FormHost {
  definition!: FormDefinition;
  readonly configuration = systemConfiguration;
  readyCount = 0;
}

@Component({
  selector: 'jsr-view-host',
  imports: [JsonSchemaView],
  templateUrl: './view-host.html',
  changeDetection: ChangeDetectionStrategy.Default,
})
class ViewHost {
  definition!: ViewDefinition;
  readonly configuration = systemConfiguration;
  readyCount = 0;
}

describe('KitRenderingTests', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [...provideJsonSchemaRendererKit()] });
  });

  function renderForm(uiSchema: UiSchema): ComponentFixture<FormHost> {
    const fixture = TestBed.createComponent(FormHost);
    fixture.componentInstance.definition = { jsonSchema, uiSchema };
    fixture.detectChanges();
    return fixture;
  }

  function renderView(uiSchema: UiSchema): ComponentFixture<ViewHost> {
    const fixture = TestBed.createComponent(ViewHost);
    fixture.componentInstance.definition = { jsonSchema, uiSchema };
    fixture.detectChanges();
    return fixture;
  }

  function element(fixture: ComponentFixture<unknown>): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  it('renders layouts and contents with their options', () => {
    const fixture = renderForm(
      column([
        content('headings', { level: 3, text: 'Title' }),
        content('paragraph', { text: 'Body' }),
        content('bullet-list'),
        content('banner', { variant: 'warning', title: 'Careful', message: 'Details' }),
        content('status-icon', { kind: 'success', message: 'Saved' }),
        {
          elementType: ElementType.Layout,
          layoutSelector: 'row-layout',
          elements: [content('paragraph'), content('paragraph')],
        },
      ]),
    );

    const root = element(fixture);
    expect(root.querySelector('h3')?.textContent).toBe('Title');
    expect(root.querySelector('p')?.textContent).toBe('Body');
    expect(root.querySelectorAll('ul li').length).toBe(2);
    expect(root.querySelector('.alert-warning')?.getAttribute('role')).toBe('alert');
    expect(root.querySelector('.status-msg')?.classList.contains('text-success')).toBe(true);
    expect(root.querySelectorAll('.row > .col-12.col-md').length).toBe(2);
  });

  it('defaults the heading level to 2', () => {
    const fixture = renderForm(column([content('headings', { text: 'Default' })]));

    expect(element(fixture).querySelector('h2')?.textContent).toBe('Default');
  });

  it('renders every form control and signals ready', () => {
    const fixture = renderForm(
      column([
        control('text-input', 'name', { label: 'Name', helpText: 'Help' }),
        control('checkbox', 'agree', { label: 'Agree' }),
        control('radio-group', 'plan'),
        control('checkbox-group', 'topics'),
        control('dropdown', 'country'),
        control('editable-table', 'items'),
      ]),
    );

    const root = element(fixture);
    expect(root.querySelector('input.form-control')).not.toBeNull();
    expect(root.querySelector('label[for="name"]')?.textContent).toBe('Name');
    expect(root.querySelectorAll('input[type="radio"]').length).toBe(2);
    expect(root.querySelectorAll('fieldset input[type="checkbox"]').length).toBe(2);
    expect(root.querySelectorAll('select.form-select option').length).toBe(3);
    expect(root.querySelectorAll('table.table-edit tbody:not(.table-add) tr').length).toBe(2);
    expect(fixture.componentInstance.readyCount).toBe(1);
  });

  it('adds and removes editable table rows', () => {
    const fixture = renderForm(column([control('editable-table', 'items')]));
    const root = element(fixture);

    root.querySelector<HTMLButtonElement>('.btn-add-row')?.click();
    fixture.detectChanges();
    expect(root.querySelectorAll('tbody:not(.table-add) tr').length).toBe(3);

    root.querySelector<HTMLButtonElement>('.btn-icon')?.click();
    fixture.detectChanges();
    expect(root.querySelectorAll('tbody:not(.table-add) tr').length).toBe(2);
  });

  it('renders view controls and signals ready', () => {
    const fixture = renderView(
      column([
        control('read-only-table', 'table'),
        control('read-only-card', 'card', { layout: 'columns', columns: 3, actionLabel: 'Edit' }),
      ]),
    );

    const root = element(fixture);
    expect(root.querySelectorAll('table tbody tr').length).toBe(2);
    expect(root.querySelector('.field-card .field-grid.field-cols-3')).not.toBeNull();
    expect(root.querySelector('.field-card .card-header a')?.textContent).toBe('Edit');
    expect(fixture.componentInstance.readyCount).toBe(1);
  });

  it('defaults the field card layout to columns', () => {
    const fixture = renderView(column([control('read-only-card', 'card')]));

    const root = element(fixture);
    expect(root.querySelector('.field-card .field-grid')).not.toBeNull();
    expect(root.querySelector('.field-card .field-rows')).toBeNull();
  });

  it('renders the field card in rows layout', () => {
    const fixture = renderView(column([control('read-only-card', 'card', { layout: 'rows' })]));

    const root = element(fixture);
    expect(root.querySelector('.field-card .field-rows')).not.toBeNull();
    expect(root.querySelector('.field-card .field-grid')).toBeNull();
  });
});
