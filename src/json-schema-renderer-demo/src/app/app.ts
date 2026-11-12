import { ChangeDetectionStrategy, Component } from '@angular/core';
import { JsonSchema, JsonSchemaForm, JsonSchemaType } from '@macrdona/json-schema-renderer-kit';

@Component({
  selector: 'app-root',
  imports: [JsonSchemaForm],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly schema: JsonSchema = {
    type: JsonSchemaType.Object,
    title: 'Demo',
    properties: {
      name: { type: JsonSchemaType.String, title: 'Name' },
    },
    required: ['name'],
  };
}
