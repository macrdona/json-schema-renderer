import { inject, Injectable } from '@angular/core';
import { FormBuilder, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { JsonSchema } from '../../models';

export interface FormField {
  name: string;
  label: string;
}

@Injectable()
export class FormService {
  private readonly formBuilder = inject(FormBuilder);

  buildForm(schema: JsonSchema): FormGroup {
    const properties = schema.properties ?? {};
    const required = new Set(schema.required ?? []);
    const controls = Object.fromEntries(
      Object.keys(properties).map((name) => [name, this.control(name, required)]),
    );

    return this.formBuilder.group(controls);
  }

  fields(schema: JsonSchema): FormField[] {
    const properties = schema.properties ?? {};

    return Object.entries(properties).map(([name, property]) => ({
      name,
      label: property.title ?? name,
    }));
  }

  private control(name: string, required: ReadonlySet<string>) {
    const validators: ValidatorFn[] = [];

    if (required.has(name)) {
      validators.push(Validators.required);
    }

    return this.formBuilder.control<string | null>(null, validators);
  }
}
