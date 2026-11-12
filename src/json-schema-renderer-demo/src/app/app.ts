import { ChangeDetectionStrategy, Component } from '@angular/core';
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
  protected readonly formDefinition: FormDefinition = {
    jsonSchema: {
      type: JsonSchemaType.Object,
      title: 'Demo',
      properties: {
        name: { type: JsonSchemaType.String, title: 'Name' },
      },
      required: ['name'],
    },
    uiSchema: {
      elementType: ElementType.Layout,
      layoutSelector: 'vertical-layout',
      elements: [
        {
          elementType: ElementType.Control,
          controlId: 'name',
          controlSelector: 'text-input',
        },
      ],
    },
  };

  protected readonly systemConfiguration: Partial<SystemConfiguration> = {
    languageCode: 'en',
    logLevel: LogLevel.Warn,
  };
}
