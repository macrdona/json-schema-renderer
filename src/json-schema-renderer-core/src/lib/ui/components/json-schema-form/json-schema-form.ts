import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { JsonSchema } from '../../../domain/models';
import { FormService } from '../../../domain/services';

@Component({
  selector: 'jsr-json-schema-form',
  imports: [ReactiveFormsModule],
  templateUrl: './json-schema-form.html',
  styleUrl: './json-schema-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [FormService],
  host: {
    class: 'jsr-json-schema-form',
  },
})
export class JsonSchemaForm {
  readonly schema = input.required<JsonSchema>();

  private readonly formService = inject(FormService);

  readonly form = computed(() => this.formService.buildForm(this.schema()));
  readonly fields = computed(() => this.formService.fields(this.schema()));
}
