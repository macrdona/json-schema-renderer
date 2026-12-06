# @macrdona/json-schema-renderer-kit

A companion to [`@macrdona/json-schema-renderer-core`](../json-schema-renderer-core/README.md) that handles the work most applications would otherwise repeat. It validates Form Data against the standard JSON Schema keywords, and gives you base classes for building Elements that are accessible and behave consistently.

The kit has no visual components either. You still design every Element. The kit supplies the plumbing underneath, so each component only has to decide how it looks.

## What's included

- **Validators** for every standard JSON Schema keyword, registered with a single provider call, with error messages in English and Spanish.
- **Base classes** for layouts, form controls, and view controls. They handle labels, help text, `aria-describedby` wiring, error display timing, hidden and disabled states, and checks that a control is bound to a property of the right type.
- **Choice data sources**, a way to supply the options of dropdowns, radio groups, and similar controls from the schema, from a fixed list, or from a function that reloads when another field changes.
- **Option helpers** that read and validate the `options` passed to an Element in the UI Schema.

## Installation

```bash
npm install @macrdona/json-schema-renderer-core @macrdona/json-schema-renderer-kit
```

The kit requires Angular 22.2 or later and `@macrdona/json-schema-renderer-core` 2.x.

## Getting started

Add the kit's validators to your application providers, next to the Elements you register:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideJsonSchemaRendererKit } from '@macrdona/json-schema-renderer-kit';

export const appConfig: ApplicationConfig = {
  providers: [...provideJsonSchemaRendererKit()],
};
```

Then turn validation on for the Forms that need it with `enableFormDataValidation: true` in the system configuration.

## Validation

Once registered, the validators enforce what the data schema already says. `required`, `type`, `enum`, and `const` apply to every property. Strings are checked against `minLength`, `maxLength`, `pattern`, and `format` (`email`, `url`, `phone`, and `us-phone`). Numbers are checked against `minimum`, `maximum`, their exclusive variants, and `multipleOf`. Arrays are checked against `minItems`, `maxItems`, and `uniqueItems`.

Each error is named after the keyword that failed, so your Elements can display or style errors consistently. If you only need some of the validators, each one is exported individually and can be registered on its own.

## Building elements with the kit

Extending a kit base class instead of a core one gives a component the behavior users expect from a form, without writing it each time:

- **`AbstractKitSimpleFormControl (extends AbstractKitFormControl)`** for controls bound to a single input, such as a text field or checkbox. It shows validation errors only after the user leaves the field.
- **`AbstractKitChoiceFormControl (extends AbstractKitFormControl)`** for controls that offer a list of options, such as a dropdown or radio group. It loads the options from a choice data source.
- **`AbstractKitFormControl`** for controls that manage their own value.
- **`AbstractKitLayout`** for layouts. A layout hides itself when every control inside it is hidden.
- **`AbstractKitViewControl`** for read-only controls inside a View.

Here is a star rating built on the kit. The label, help text, disabled state, and `aria-describedby` all come from the base class:

```ts
import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { JsonSchema, JsonSchemaType, TranslatePipe } from '@macrdona/json-schema-renderer-core';
import {
  AbstractKitSimpleFormControl,
  TranslatableOptionSchema,
  readInteger,
} from '@macrdona/json-schema-renderer-kit';

@Component({
  selector: 'app-rating',
  imports: [TranslatePipe],
  template: `
    <fieldset [attr.aria-describedby]="describedBy()">
      <legend>{{ label() | translate: languageCode() }}</legend>
      @for (star of stars(); track star) {
        <button
          type="button"
          [disabled]="isDisabled()"
          [attr.aria-pressed]="controlValue() === star"
          (blur)="onBlur()"
          (click)="select(star)"
        >
          {{ star }}
        </button>
      }
      @if (helpText(); as help) {
        <p [id]="helpId()">{{ help | translate: languageCode() }}</p>
      }
    </fieldset>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[hidden]': 'isHidden()' },
})
export class Rating extends AbstractKitSimpleFormControl {
  static readonly controlSelector = 'rating';

  protected override readonly compatibleSchemaTypes = [JsonSchemaType.Integer];

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      label: TranslatableOptionSchema,
      helpText: TranslatableOptionSchema,
      max: { type: JsonSchemaType.Integer, minimum: 1 },
    },
  };

  protected readonly stars = computed(() => {
    const max = readInteger(this.uiElement().options, 'max', 5);
    return Array.from({ length: max }, (_, index) => index + 1);
  });

  protected select(value: number): void {
    this.formDataApi.markAsDirty(this.controlId());
    this.formDataApi.updateValue(this.controlId(), value);
  }
}
```

Register it like any other Element, through the core's [injection tokens](../json-schema-renderer-core/README.md#building-elements). The base classes track whether an Element is hidden, and you choose how to apply it, as the `host` binding above does.

The [demo application](../json-schema-renderer-demo/src/app/elements) contains a full set of Elements built this way, including layouts, content, inputs, choice controls, tables, and read-only cards. They make a good starting point for your own.

## Choices and data sources

Choice controls get their options from one of three sources, chosen per control with the `choicesSource` option in the UI Schema:

- **`enum`** uses the property's `enum` values, labeled by its `enumNames`.
- **`async`** uses an observable you register once for the control, for example a list fetched from an API.
- **`multi`** uses a function you register for the control. It is called again whenever the options need to change, typically with the value of another field, as with a region list that depends on the selected country.

Data sources are registered through `DataSourceApi` before the Form renders:

```ts
import { Component, inject } from '@angular/core';
import { TranslatableType, type Translatable } from '@macrdona/json-schema-renderer-core';
import { DataSourceApi, type DataSourceOptions } from '@macrdona/json-schema-renderer-kit';
import { of } from 'rxjs';

const label = (text: string): Translatable => ({
  type: TranslatableType.TranslationKey,
  translation: text,
});

@Component({
  /* ... */
})
export class AddressForm {
  readonly #dataSources = inject(DataSourceApi);
  readonly #regions = inject(RegionService);

  constructor() {
    const countries: DataSourceOptions = new Map([
      ['US', label('United States')],
      ['CA', label('Canada')],
    ]);

    this.#dataSources.registerAsync('country', of(countries));
    this.#dataSources.registerMulti('region', (country) =>
      this.#regions.getRegions(country), // Observable<DataSourceOptions>
    );
  }
}
```

The base class loads `enum` and `async` options by itself. With `multi`, the reload is triggered by the view model, so the control listens for the `loadChoices` and `valueChanged` element changes described below and asks the data source for new options. The demo's [dropdown](../json-schema-renderer-demo/src/app/elements/form-controls/dropdown/dropdown.ts) shows how. When reloaded options no longer include the current value, the value is cleared.

## Element changes

The kit gives meaning to four element changes, which you attach to controls in the view model schema:

- **`hidden`** hides an Element without destroying it. A hidden form control is also disabled, so its value is left out of validation and submit.
- **`disabled`** disables a form control.
- **`loadChoices`** asks a `multi` choice control to load its options using the value of another field. Pair it with an `onInit` trigger to load options for the initial data.
- **`valueChanged`** asks a `multi` choice control to reload its options when a watched field changes.

The base classes handle `hidden` and `disabled` for you. Prefer them over the core's `disableControl` and `enableControl` actions, so a control stays disabled for as long as any rule says it should.

```ts
viewModelSchema: {
  controls: [
    {
      controlId: 'region',
      bindings: [
        {
          type: 'elementChange',
          change: 'hidden',
          rule: {
            trigger: { event: 'always', watchFields: ['country'] },
            condition: { propertyId: 'country', operator: 'eq', value: null },
          },
        },
        {
          type: 'elementChange',
          change: 'valueChanged',
          rule: {
            trigger: { event: 'onChange', watchFields: ['country'] },
            condition: { const: true },
          },
        },
      ],
    },
  ],
}
```

## Learn more

- [Project overview](../../README.md): how the libraries fit together.
- [Core README](../json-schema-renderer-core/README.md): rendering Forms and Views, writing definitions, and building Elements.
