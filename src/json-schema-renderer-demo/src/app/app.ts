import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  ElementType,
  FormDefinition,
  JsonSchemaForm,
  JsonSchemaType,
  LogLevel,
  SystemConfiguration,
} from '@macrdona/json-schema-renderer-core';

@Component({
  selector: 'app-root',
  imports: [JsonSchemaForm],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly isReady = signal(false);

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

  protected readonly systemConfiguration: Partial<SystemConfiguration> = {
    languageCode: 'en',
    logLevel: LogLevel.Warn,
  };

  protected onReady(): void {
    this.isReady.set(true);
  }
}
