import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { JsonSchemaForm as CoreJsonSchemaForm } from '@macrdona/json-schema-renderer-core';
import { JsonSchema } from '../../../domain/models';
import { FormService } from '../../../domain/services';

@Component({
  selector: 'jsr-json-schema-kit-form',
  imports: [CoreJsonSchemaForm],
  templateUrl: './json-schema-form.html',
  styleUrl: './json-schema-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [FormService],
  host: {
    class: 'jsr-json-schema-kit-form',
  },
})
export class JsonSchemaForm {
  readonly schema = input.required<JsonSchema>();

  private readonly formService = inject(FormService);

  readonly normalizedSchema = computed(() => this.formService.normalize(this.schema()));
}
