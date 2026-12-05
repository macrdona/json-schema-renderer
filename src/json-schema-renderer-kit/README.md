# @macrdona/json-schema-renderer-kit

Validators and abstract component bases for `@macrdona/json-schema-renderer-core`. The kit ships no visual components. It registers the standard JSON Schema validators and provides the base classes, data-source API, and option helpers used to build layouts, content, form controls, and view controls.

## Installation

```bash
npm install @macrdona/json-schema-renderer-core @macrdona/json-schema-renderer-kit
```

Peer dependencies: `@angular/core`, `@angular/common`, `@angular/forms` (^22.2) and `@macrdona/json-schema-renderer-core`.

## Setup

Register the validators in your application providers:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideJsonSchemaRendererKit } from '@macrdona/json-schema-renderer-kit';

export const appConfig: ApplicationConfig = {
  providers: [...provideJsonSchemaRendererKit()],
};
```

`provideJsonSchemaRendererKit()` registers validators only. Register layouts, content, form controls, and view controls with the core element tokens.

## Validators

The registered validators cover the standard JSON Schema keywords. They run when the system configuration sets `enableFormDataValidation: true`.

| Group | Keywords |
| --- | --- |
| General | `type`, `required`, `enum`, `const` |
| String | `minLength`, `maxLength`, `pattern`, `format` |
| Number | `minimum`, `maximum`, `exclusiveMinimum`, `exclusiveMaximum`, `multipleOf` |
| Array | `minItems`, `maxItems`, `uniqueItems` |

Supported `format` values: `email`, `url`, `phone`, and `us-phone`.

Error messages are provided in English (`en`) and Spanish (`es`). The error `type` matches the keyword, available as `ValidationErrorType`. Each validator is also exported individually (for example `requiredValidator`) for use in a custom provider set.

## Building components

Extend a kit base class when a component should share the kit's label, help text, `aria-describedby`, hidden and disabled handling, and schema type checks:

| Base class | Use for |
| --- | --- |
| `AbstractKitSimpleFormControl` | Form controls bound to a single value. |
| `AbstractKitChoiceFormControl` | Form controls with `enum`, `async`, or `multi` choices. |
| `AbstractKitFormControl` | Form controls with custom value handling, such as tables. |
| `AbstractKitLayout` | Layouts that hide with their children. |
| `AbstractKitViewControl` | Read-only controls that hide on a hidden element change. |

`KitFormControlOption` names the shared form-control options (`label`, `helpText`, `choicesSource`, and others). `ChoiceSource` and `CHOICE_SOURCES` name the choice sources. `readTranslatable`, `readOptionalTranslatable`, `readEnum`, `readInteger`, and `TranslatableOptionSchema` read and validate element options.

Register the component with the matching core token:

```ts
providers: [
  ...provideJsonSchemaRendererKit(),
  { provide: CUSTOM_FORM_CONTROLS_TOKENS, useValue: Rating, multi: true },
];
```

See [Custom elements](../json-schema-renderer-core/README.md#custom-elements) in the core README.

## Choices and data sources

`AbstractKitChoiceFormControl` loads choices from one source, selected by the `choicesSource` option:

| Source | Choices come from |
| --- | --- |
| `enum` | The property schema `enum` values, labeled by `enumNames` at the same index. |
| `async` | An observable registered once for the control. |
| `multi` | A function registered for the control, called with a parameter (typically another field's value) each time choices reload. |

Register data sources with `DataSourceApi` before the form renders. Option maps are keyed by value, with a `Translatable` label.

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

`DataSourceApi` is provided in the root injector, and each control ID can have one source of each kind.

When new choices no longer include the current value, the value is cleared.

## Element changes

Kit base classes respond to these element changes. Use the `ElementChange` constants to reference them.

| Change | Supported by | Effect |
| --- | --- | --- |
| `hidden` | Form controls, view controls, layouts | Hides the element while the condition is met, without destroying it. Hidden form controls are also disabled, so their values are excluded from validation and submit. A layout hides itself when every hideable child is hidden. |
| `disabled` | Form controls | Disables the control while the condition is met. |
| `loadChoices` | Choice controls (`multi`) | Loads choices using the current value of the payload `propertyId`. |
| `valueChanged` | Choice controls (`multi`) | Loads choices using the payload `value`, or the watched field's current value. |

A control stays disabled while any `hidden` or `disabled` change is active.

A `JsonSchemaRendererKitError` is thrown when a control is bound to a property whose schema type it does not support, and when a data source is registered twice for the same control.
