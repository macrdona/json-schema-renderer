import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ElementType,
  FormDefinition,
  JsonSchemaForm,
  JsonSchemaType,
  JsonSchemaView,
  LogLevel,
  SchemaValidationError,
  SystemConfiguration,
  TranslatableType,
  UiSchema,
  ViewDefinition,
} from '@macrdona/json-schema-renderer-core';
import { of } from 'rxjs';
import { DataSourceApi, provideJsonSchemaRendererKit } from '@macrdona/json-schema-renderer-kit';
import { provideDemoElements } from '../provide-demo-elements';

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
          quantity: { type: JsonSchemaType.Integer, default: 1 },
        },
      },
    },
    card: {
      type: JsonSchemaType.Object,
      properties: {
        accountId: { type: JsonSchemaType.String },
        owner: { type: JsonSchemaType.String },
      },
    },
  },
} as const;

const sampleTableData = {
  items: [
    { item: 'Option 1', quantity: 2 },
    { item: 'Option 2', quantity: 1 },
  ],
};

const sampleCardData = {
  card: {
    accountId: 'ACC-20418',
    owner: 'Priya Raman',
  },
};

const partialFormData = {
  name: 'Ada',
  agree: true,
  plan: 'Option 1',
  topics: ['Option 2'],
  country: 'Option 1',
  items: [{ item: 'Notebook', quantity: 3 }],
};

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

const translationKey = (translation: string) => ({
  type: TranslatableType.TranslationKey,
  translation,
});

const sampleChoiceOptions = new Map([
  ['Option 1', translationKey('Option 1')],
  ['Option 2', translationKey('Option 2')],
]);

function registerChoiceSources(): void {
  const dataSourceApi = TestBed.inject(DataSourceApi);
  dataSourceApi.registerAsync('plan', of(sampleChoiceOptions));
  dataSourceApi.registerAsync('topics', of(sampleChoiceOptions));
  dataSourceApi.registerAsync('country', of(sampleChoiceOptions));
}

const tableColumn = (propertyId: string, label: string) => ({
  propertyId,
  label: translationKey(label),
});

const sampleTableColumns = [tableColumn('item', 'Item'), tableColumn('quantity', 'Qty')];

const editableTableOptions = { columns: sampleTableColumns };

const sampleCardFields = [
  { propertyId: 'accountId', label: translationKey('Account ID'), monospace: true },
  { propertyId: 'owner', label: translationKey('Owner') },
];

const sampleCardOptions = { fields: sampleCardFields };

@Component({
  selector: 'jsr-form-host',
  imports: [JsonSchemaForm],
  templateUrl: './form-host.html',
  changeDetection: ChangeDetectionStrategy.Default,
})
class FormHost {
  definition!: FormDefinition;
  formData: Record<string, unknown> | null = null;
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
  viewData: Record<string, unknown> | null = null;
  readonly configuration = systemConfiguration;
  readyCount = 0;
}

describe('DemoRenderingTests', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [...provideJsonSchemaRendererKit(), ...provideDemoElements()],
    });
  });

  function renderForm(
    uiSchema: UiSchema,
    formData: Record<string, unknown> | null = null,
  ): ComponentFixture<FormHost> {
    const fixture = TestBed.createComponent(FormHost);
    fixture.componentInstance.definition = { formDataSchema: jsonSchema, uiSchema };
    fixture.componentInstance.formData = formData;
    fixture.detectChanges();
    return fixture;
  }

  function renderView(
    uiSchema: UiSchema,
    viewData: Record<string, unknown> | null = null,
  ): ComponentFixture<ViewHost> {
    const fixture = TestBed.createComponent(ViewHost);
    fixture.componentInstance.definition = { viewDataSchema: jsonSchema, uiSchema };
    fixture.componentInstance.viewData = viewData;
    fixture.detectChanges();
    return fixture;
  }

  function element(fixture: ComponentFixture<unknown>): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  it('should render layouts and contents with their options', () => {
    const fixture = renderForm(
      column([
        content('headings', { level: 3, text: translationKey('Title') }),
        content('paragraph', { text: translationKey('Body') }),
        content('bullet-list', {
          items: [translationKey('Option 1'), translationKey('Option 2')],
        }),
        content('banner', {
          variant: 'warning',
          title: translationKey('Careful'),
          message: translationKey('Details'),
        }),
        content('status-icon', { kind: 'success', message: translationKey('Saved') }),
        {
          elementType: ElementType.Layout,
          layoutSelector: 'row-layout',
          elements: [
            content('paragraph', { text: translationKey('Left') }),
            content('paragraph', { text: translationKey('Right') }),
          ],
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

  it('should default the heading level to 2', () => {
    const fixture = renderForm(column([content('headings', { text: translationKey('Default') })]));

    expect(element(fixture).querySelector('h2')?.textContent).toBe('Default');
  });

  it('should render every form control and signal ready', () => {
    registerChoiceSources();
    const fixture = renderForm(
      column([
        control('text-input', 'name', {
          label: translationKey('Name'),
          helpText: translationKey('Help'),
        }),
        control('checkbox', 'agree', { label: translationKey('Agree') }),
        control('radio-group', 'plan', { label: translationKey('Plan') }),
        control('checkbox-group', 'topics', { label: translationKey('Topics') }),
        control('dropdown', 'country', { label: translationKey('Country') }),
        control('editable-table', 'items', editableTableOptions),
      ]),
      sampleTableData,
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

  it('should render empty form controls when form data is absent', () => {
    const fixture = renderForm(
      column([
        control('text-input', 'name', { label: translationKey('Name') }),
        control('checkbox', 'agree', { label: translationKey('Agree') }),
        control('editable-table', 'items', editableTableOptions),
      ]),
    );

    const root = element(fixture);
    expect(root.querySelector<HTMLInputElement>('#name')?.value).toBe('');
    expect(root.querySelector<HTMLInputElement>('#agree')?.checked).toBe(false);
    expect(root.querySelectorAll('table.table-edit tbody:not(.table-add) tr').length).toBe(0);
  });

  it('should fail to load the form when the form definition is invalid', () => {
    const fixture = TestBed.createComponent(FormHost);
    fixture.componentInstance.definition = {
      formDataSchema: jsonSchema,
      uiSchema: {
        elementType: ElementType.Control,
        controlId: 'bad id',
        controlSelector: 'text-input',
      },
    };

    expect(() => fixture.detectChanges()).toThrow(SchemaValidationError);
    expect(fixture.componentInstance.readyCount).toBe(0);
    expect(element(fixture).querySelector('input.form-control')).toBeNull();
  });

  it('should bind partial form data into form controls', () => {
    registerChoiceSources();
    const fixture = renderForm(
      column([
        control('text-input', 'name', { label: translationKey('Name') }),
        control('checkbox', 'agree', { label: translationKey('Agree') }),
        control('radio-group', 'plan', { label: translationKey('Plan') }),
        control('checkbox-group', 'topics', { label: translationKey('Topics') }),
        control('dropdown', 'country', { label: translationKey('Country') }),
        control('editable-table', 'items', editableTableOptions),
      ]),
      partialFormData,
    );

    const root = element(fixture);
    expect(root.querySelector<HTMLInputElement>('#name')?.value).toBe('Ada');
    expect(root.querySelector<HTMLInputElement>('#agree')?.checked).toBe(true);
    expect(root.querySelector<HTMLInputElement>('#plan-0')?.checked).toBe(true);
    expect(root.querySelector<HTMLInputElement>('#topics-1')?.checked).toBe(true);
    const country = root.querySelector<HTMLSelectElement>('#country');
    expect(country?.options[country.selectedIndex]?.textContent).toBe('Option 1');
    expect(root.querySelectorAll('table.table-edit tbody:not(.table-add) tr').length).toBe(1);
    expect(root.querySelector<HTMLInputElement>('#items-item-0')?.value).toBe('Notebook');
  });

  it('should add and remove editable table rows', () => {
    const fixture = renderForm(
      column([control('editable-table', 'items', editableTableOptions)]),
      sampleTableData,
    );
    const root = element(fixture);

    root.querySelector<HTMLButtonElement>('.btn-add-row')?.click();
    fixture.detectChanges();
    expect(root.querySelectorAll('tbody:not(.table-add) tr').length).toBe(3);

    root.querySelector<HTMLButtonElement>('.btn-icon')?.click();
    fixture.detectChanges();
    expect(root.querySelectorAll('tbody:not(.table-add) tr').length).toBe(2);
  });

  it('should render view controls and signal ready', () => {
    const fixture = renderView(
      column([
        control('read-only-table', 'items', editableTableOptions),
        control('read-only-card', 'card', {
          ...sampleCardOptions,
          title: translationKey('Account details'),
          layout: 'columns',
          columns: 3,
          actionLabel: translationKey('Edit'),
        }),
      ]),
      { ...sampleTableData, ...sampleCardData },
    );

    const root = element(fixture);
    expect(root.querySelectorAll('table tbody tr').length).toBe(2);
    const fieldGrid = root.querySelector<HTMLElement>('.field-card .field-grid');
    expect(fieldGrid).not.toBeNull();
    expect(fieldGrid?.style.getPropertyValue('--field-cols')).toBe('3');
    expect(root.querySelector('.field-card .card-header a')?.textContent).toBe('Edit');
    expect(fixture.componentInstance.readyCount).toBe(1);
  });

  it('should default the field card layout to columns', () => {
    const fixture = renderView(
      column([control('read-only-card', 'card', sampleCardOptions)]),
      sampleCardData,
    );

    const root = element(fixture);
    expect(root.querySelector('.field-card .field-grid')).not.toBeNull();
    expect(root.querySelector('.field-card .field-rows')).toBeNull();
  });

  it('should render the field card in rows layout', () => {
    const fixture = renderView(
      column([control('read-only-card', 'card', { ...sampleCardOptions, layout: 'rows' })]),
      sampleCardData,
    );

    const root = element(fixture);
    expect(root.querySelector('.field-card .field-rows')).not.toBeNull();
    expect(root.querySelector('.field-card .field-grid')).toBeNull();
  });
});
