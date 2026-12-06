# @macrdona/json-schema-renderer-core

The rendering engine behind JSON Schema Renderer. Give it a definition made of JSON schemas, and it builds an Angular Reactive Form, runs the behavior rules you declared, and renders the result with your own components.

The core ships no visual components. You decide what every layout, control, and piece of content looks like, and the core takes care of the form model, validation, and behavior. For validators and base classes that speed up building those components, add [`@macrdona/json-schema-renderer-kit`](../json-schema-renderer-kit/README.md).

## What it does

- **Renders Forms and Views.** `<json-schema-form>` renders an editable Form and returns its data on submit. `<json-schema-view>` renders the same layout as a read-only display.
- **Builds the form model for you.** The data schema becomes an Angular Reactive Form, with a control for every value, nested objects and arrays included.
- **Validates your definitions.** Schemas and element options are checked when a render starts, so a broken definition fails early with a clear error.
- **Runs declarative behavior.** Rules in the view model schema set, clear, and copy values, enable and disable controls, and signal your components when something changes.
- **Keeps renders independent.** Each Form and View has its own state, so several can share a page.

## Installation

```bash
npm install @macrdona/json-schema-renderer-core
```

The core requires Angular 22.2 or later (`@angular/core`, `@angular/common`, `@angular/forms`) and `rxjs` 7.8.

## Getting started

### 1. Build an Element

Every selector in a definition is answered by a component you register. Here is a minimal text input:

```ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AbstractCustomFormControl, JsonSchema } from '@macrdona/json-schema-renderer-core';

@Component({
  selector: 'app-text-input',
  template: `
    <label [for]="uiElement().controlId">{{ uiElement().controlId }}</label>
    <input
      [id]="uiElement().controlId"
      [value]="controlValue() ?? ''"
      (input)="onInput($event)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TextInput extends AbstractCustomFormControl {
  static readonly controlSelector = 'text-input';

  readonly optionsSchema: JsonSchema = { type: 'object' };

  protected onInput(event: Event): void {
    const controlId = this.uiElement().controlId;
    this.formDataApi.markAsDirty(controlId);
    this.formDataApi.updateValue(controlId, (event.target as HTMLInputElement).value);
  }
}
```

### 2. Register it

```ts
import { ApplicationConfig } from '@angular/core';
import { CUSTOM_FORM_CONTROLS_TOKENS } from '@macrdona/json-schema-renderer-core';

export const appConfig: ApplicationConfig = {
  providers: [{ provide: CUSTOM_FORM_CONTROLS_TOKENS, useValue: TextInput, multi: true }],
};
```

### 3. Render a Form

```ts
import { Component, viewChild } from '@angular/core';
import { FormDefinition, FormSubmitStatus, JsonSchemaForm } from '@macrdona/json-schema-renderer-core';

@Component({
  selector: 'app-contact-form',
  imports: [JsonSchemaForm],
  template: `
    <json-schema-form
      [formDefinition]="definition"
      [systemConfiguration]="{ languageCode: 'en' }"
      [formData]="{ email: 'jane@example.com' }"
    />
    <button type="button" (click)="submit()">Submit</button>
  `,
})
export class ContactForm {
  readonly form = viewChild.required(JsonSchemaForm);

  readonly definition: FormDefinition = {
    formDataSchema: {
      type: 'object',
      properties: { email: { type: 'string' } },
    },
    uiSchema: { elementType: 'control', controlId: 'email', controlSelector: 'text-input' },
  };

  submit(): void {
    const result = this.form().submit();
    if (result.status === FormSubmitStatus.Valid) {
      // result.data holds the form data
    } else {
      // result.errors lists the invalid controls
    }
  }
}
```

`<json-schema-view>` works the same way, with a `viewDefinition` and `viewData` in place of the form inputs. It emits `viewReady` once rendered, just as a Form emits `formReady`.

## Writing definitions

A definition bundles up to four schemas. Each one answers a different question about the render.

### The data schema: what is the data?

A standard [JSON Schema Draft-07](https://json-schema.org/draft-07/json-schema-release-notes) object schema. The core supports types (including nullable types such as `["string", "null"]`), `required`, nested `properties` and `items`, `$ref` with `definitions`, and the standard validation keywords. `enum` values can be paired with human-readable `enumNames`.

### The UI schema: how is it laid out?

A tree of Elements with a single root. **Layouts** arrange child Elements, **Controls** bind to a property ID, and **Content** renders static information. Each Element names the selector of the component that renders it, and can pass `options` that the component validates against its own schema.

```ts
uiSchema: {
  elementType: 'layout',
  layoutSelector: 'column-layout',
  elements: [
    { elementType: 'content', contentSelector: 'headings' },
    { elementType: 'control', controlId: 'email', controlSelector: 'text-input' },
    { elementType: 'control', controlId: 'phone', controlSelector: 'text-input' },
  ],
}
```

### The view model schema: how does it behave?

Optional rules attached to Controls. Each rule has a **trigger** that decides when it is evaluated (`onInit`, `onChange` of watched fields, or `always`) and a **condition** that decides whether it applies. Conditions compare a property against a value using operators such as `eq`, `gt`, `rgx`, and `in`, and can be combined with `allOf`, `anyOf`, and `not`.

A rule produces one of two things:

- A **control action**, carried out by the core: set, clear, or copy a value, or enable or disable the control.
- An **element change**, a named signal such as `hidden` delivered to the component, which decides how to respond. The core defines no change names; your components, or the kit base classes, do.

```ts
viewModelSchema: {
  controls: [
    {
      controlId: 'region',
      bindings: [
        {
          type: 'controlAction',
          action: 'clearValue',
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

### Supplemental data: what else do the rules need?

Read-only data, described by its own schema, that rule conditions can reference without it becoming part of the Form. Pass it through the `supplementalData` input.

## Building elements

There are four kinds of Element. Each extends a base class from the core, declares a static selector, and is registered through its own injection token:

| Element | Base class | Token |
| --- | --- | --- |
| Layout | `AbstractCustomLayout` | `CUSTOM_LAYOUTS_TOKENS` |
| Content | `AbstractCustomContent` | `CUSTOM_CONTENTS_TOKENS` |
| Form control | `AbstractCustomFormControl` | `CUSTOM_FORM_CONTROLS_TOKENS` |
| View control | `AbstractCustomViewControl` | `CUSTOM_VIEW_CONTROLS_TOKENS` |

The base classes keep each component in sync with the Form. A form control can read its value, errors, and events as signals and observables, and update the Form through the injected APIs. Inside any Element you can inject `FormDataApi` or `ViewDataApi` to read and change data, `SchemaApi` to inspect the schema, `ElementChangeApi` to observe element changes, and `SystemConfigurationApi` and `LoggerApi` for the current configuration and logging.

The [kit base classes](../json-schema-renderer-kit/README.md#building-elements-with-the-kit) build on these with labels, help text, accessibility attributes, and hidden and disabled handling, and the [demo application](../json-schema-renderer-demo/src/app/elements) has complete examples of every kind.

## Validation

Validation is opt-in. Set `enableFormDataValidation: true` in the system configuration and register validators through `CUSTOM_VALIDATORS_TOKENS`. Each validator decides from the property schema whether it applies. The kit registers validators for every standard JSON Schema keyword, and you can add your own beside them.

Errors from outside the Form, such as a server response, can be applied to controls through the `externalErrors` input.

## Localization

Every label and message is a `Translatable`: either a translation key resolved by your translation library, or an object holding the text for each language. The configured `languageCode` picks the language. To connect a translation library, provide your own `TranslationService`.

## Configuration

The `systemConfiguration` input sets the language code (required), the log level, whether validation runs, and whether empty values are removed from the submitted data.

## Errors

Errors thrown by the core extend `JsonSchemaRendererCoreError`, and their messages start with `[json-schema-renderer]`. Most are raised when a render starts, for example when a schema or an Element's options are invalid, or when a Control references a property that does not exist.

## Learn more

- [Project overview](../../README.md): how the libraries fit together.
- [Kit README](../json-schema-renderer-kit/README.md): validators, choice data sources, and the kit base classes.
- [Demo application](../json-schema-renderer-demo): a working setup with sample Elements.
