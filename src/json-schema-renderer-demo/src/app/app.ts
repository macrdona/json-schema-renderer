import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  ElementType,
  FormDefinition,
  JsonSchemaForm,
  JsonSchemaType,
  JsonSchemaView,
  LogLevel,
  SystemConfiguration,
  ViewDefinition,
} from '@macrdona/json-schema-renderer-core';

const Theme = {
  Light: 'light',
  Dark: 'dark',
} as const;

type Theme = (typeof Theme)[keyof typeof Theme];

@Component({
  selector: 'app-root',
  imports: [JsonSchemaForm, JsonSchemaView],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly Theme = Theme;
  protected readonly theme = signal<Theme>(Theme.Light);
  protected readonly isFormReady = signal(false);
  protected readonly isViewReady = signal(false);

  protected readonly formDefinition: FormDefinition = {
    jsonSchema: {
      type: JsonSchemaType.Object,
      title: 'Demo',
      properties: {
        firstName: { type: JsonSchemaType.String, title: 'First name' },
        lastName: { type: JsonSchemaType.String, title: 'Last name' },
        email: { type: JsonSchemaType.String, title: 'Email address' },
        subscribe: { type: JsonSchemaType.Boolean, title: 'Subscribe' },
        plan: { type: JsonSchemaType.String, title: 'Plan' },
        topics: { type: JsonSchemaType.Array, items: { type: JsonSchemaType.String } },
        country: { type: JsonSchemaType.String, title: 'Country' },
        items: { type: JsonSchemaType.Array, items: { type: JsonSchemaType.Object } },
      },
      required: ['firstName'],
    },
    uiSchema: {
      elementType: ElementType.Layout,
      layoutSelector: 'column-layout',
      elements: [
        {
          elementType: ElementType.Content,
          contentSelector: 'headings',
          options: { level: 2, text: 'Create your profile' },
        },
        {
          elementType: ElementType.Content,
          contentSelector: 'paragraph',
          options: { text: 'Tell us a little about yourself. Every field below is a sample.' },
        },
        {
          elementType: ElementType.Content,
          contentSelector: 'banner',
          options: {
            variant: 'info',
            title: 'Heads up',
            message: 'This demo renders every component from the kit.',
          },
        },
        {
          elementType: ElementType.Layout,
          layoutSelector: 'row-layout',
          elements: [
            {
              elementType: ElementType.Control,
              controlId: 'firstName',
              controlSelector: 'text-input',
              options: { label: 'First name' },
            },
            {
              elementType: ElementType.Control,
              controlId: 'lastName',
              controlSelector: 'text-input',
              options: { label: 'Last name' },
            },
          ],
        },
        {
          elementType: ElementType.Control,
          controlId: 'email',
          controlSelector: 'text-input',
          options: { label: 'Email address', helpText: 'We only use it to send receipts.' },
        },
        {
          elementType: ElementType.Layout,
          layoutSelector: 'row-layout',
          elements: [
            {
              elementType: ElementType.Control,
              controlId: 'plan',
              controlSelector: 'radio-group',
              options: { label: 'Plan' },
            },
            {
              elementType: ElementType.Control,
              controlId: 'topics',
              controlSelector: 'checkbox-group',
              options: { label: 'Notify me about' },
            },
          ],
        },
        {
          elementType: ElementType.Control,
          controlId: 'country',
          controlSelector: 'dropdown',
          options: { label: 'Country' },
        },
        {
          elementType: ElementType.Control,
          controlId: 'subscribe',
          controlSelector: 'checkbox',
          options: { label: 'Email me product updates' },
        },
        {
          elementType: ElementType.Control,
          controlId: 'items',
          controlSelector: 'editable-table',
          options: { caption: 'Line items. Edit any cell.' },
        },
        {
          elementType: ElementType.Content,
          contentSelector: 'headings',
          options: { level: 3, text: 'Before you submit' },
        },
        {
          elementType: ElementType.Content,
          contentSelector: 'bullet-list',
          options: { items: ['Review your details', 'Accept the terms', 'Choose a plan'] },
        },
        {
          elementType: ElementType.Content,
          contentSelector: 'status-icon',
          options: { kind: 'success', message: 'Your draft is saved.' },
        },
      ],
    },
  };

  protected readonly viewDefinition: ViewDefinition = {
    jsonSchema: {
      type: JsonSchemaType.Object,
      title: 'View demo',
      properties: {
        summary: { type: JsonSchemaType.Array, items: { type: JsonSchemaType.Object } },
        details: { type: JsonSchemaType.Object },
        detailsRows: { type: JsonSchemaType.Object },
      },
    },
    uiSchema: {
      elementType: ElementType.Layout,
      layoutSelector: 'column-layout',
      elements: [
        {
          elementType: ElementType.Content,
          contentSelector: 'headings',
          options: { level: 2, text: 'Profile summary' },
        },
        {
          elementType: ElementType.Content,
          contentSelector: 'paragraph',
          options: { text: 'A read-only view of sample line items and field values.' },
        },
        {
          elementType: ElementType.Control,
          controlId: 'summary',
          controlSelector: 'read-only-table',
          options: { caption: 'Invoices issued in October. Amounts include tax.' },
        },
        {
          elementType: ElementType.Control,
          controlId: 'details',
          controlSelector: 'read-only-card',
          options: {
            title: 'Account details',
            layout: 'columns',
            columns: 3,
            actionLabel: 'Edit',
          },
        },
        {
          elementType: ElementType.Control,
          controlId: 'detailsRows',
          controlSelector: 'read-only-card',
          options: {
            title: 'Invoice summary',
            layout: 'rows',
          },
        },
      ],
    },
  };

  protected readonly systemConfiguration: Partial<SystemConfiguration> = {
    languageCode: 'en',
    logLevel: LogLevel.Warn,
  };

  protected onFormReady(): void {
    this.isFormReady.set(true);
  }

  protected onViewReady(): void {
    this.isViewReady.set(true);
  }

  protected setTheme(theme: Theme): void {
    this.theme.set(theme);
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-bs-theme', theme);
  }
}
