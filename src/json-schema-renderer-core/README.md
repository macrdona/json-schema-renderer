# @macrdona/json-schema-renderer-core

The rendering engine for JSON Schema forms and views in Angular. It validates your schemas, builds an Angular Reactive Form from the data schema, evaluates view model rules, and renders the UI schema with the elements you register.

The core ships no visual components. Register your own, or use [`@macrdona/json-schema-renderer-kit`](../json-schema-renderer-kit/README.md) for a ready-made Bootstrap set.

## Installation

```bash
npm install @macrdona/json-schema-renderer-core
```

Peer dependencies: `@angular/core`, `@angular/common`, `@angular/forms` (^22.2) and `rxjs` (^7.8).

## Core concepts

| Term | Meaning |
| --- | --- |
| **Form** | An editable render backed by an Angular Reactive Form. Tracks changes and validates data. |
| **View** | A read-only render. No change tracking or validation. |
| **Data schema** | JSON Schema (Draft-07) describing the form data or view data. |
| **UI schema** | A tree of elements describing how the data is rendered. |
| **Element** | A node of the UI schema: a **layout** (arranges child elements), a **control** (binds to a data property), or **content** (static output). |
| **Selector** | The name that links a UI schema element to a registered component, for example `text-input`. |
| **View model schema** | Rules that change the render at runtime through **control actions** and **element changes**. |
| **Supplemental data** | Read-only data, described by its own schema, that view model conditions can reference. |
| **Property ID** | A dotted path to a data property, for example `address.street`. Array items use index segments, for example `items.0.name`. |

## Rendering a form

```ts
import { Component, viewChild } from '@angular/core';
import {
  FormDefinition,
  FormSubmitStatus,
  JsonSchemaForm,
  SystemConfiguration,
} from '@macrdona/json-schema-renderer-core';

@Component({
  selector: 'app-contact-form',
  imports: [JsonSchemaForm],
  template: `
    <json-schema-form
      [formDefinition]="definition"
      [systemConfiguration]="configuration"
      [formData]="initialData"
      (formReady)="onReady()"
    />
  `,
})
export class ContactForm {
  readonly form = viewChild.required(JsonSchemaForm);

  readonly configuration: Partial<SystemConfiguration> = {
    languageCode: 'en',
    enableFormDataValidation: true,
  };

  readonly initialData = { email: 'jane@example.com' };

  readonly definition: FormDefinition = {
    formDataSchema: {
      type: 'object',
      required: ['email'],
      properties: {
        email: { type: 'string', format: 'email' },
      },
    },
    uiSchema: {
      elementType: 'control',
      controlId: 'email',
      controlSelector: 'text-input',
    },
  };

  onReady(): void {}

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

### `<json-schema-form>`

| Input | Type | Description |
| --- | --- | --- |
| `formDefinition` (required) | `FormDefinition` | The data, UI, view model, and supplemental data schemas. |
| `systemConfiguration` (required) | `Partial<SystemConfiguration>` | See [System configuration](#system-configuration). |
| `formData` | `Record<string, unknown> \| null` | The initial form data. |
| `supplementalData` | `Record<string, unknown> \| null` | Read-only data referenced by view model conditions. |
| `externalErrors` | `ExternalValidationErrors \| null` | Errors applied to controls whenever the input changes, for example errors returned by a server. |

| Output | Description |
| --- | --- |
| `formReady` | Emits once every control has rendered and the view model bindings have started. |

| Method | Description |
| --- | --- |
| `submit(): FormSubmitResult` | Validates every control and returns `{ status: 'VALID', data }` or `{ status: 'INVALID', errors }`. |

Inputs other than `externalErrors` are read once on initialization. To render a new definition, recreate the component.

### `<json-schema-view>`

Renders the same UI schema in read-only mode.

```html
<json-schema-view
  [viewDefinition]="definition"
  [systemConfiguration]="{ languageCode: 'en' }"
  [viewData]="data"
  (viewReady)="onReady()"
/>
```

| Input | Type | Description |
| --- | --- | --- |
| `viewDefinition` (required) | `ViewDefinition` | Same shape as `FormDefinition`, with `viewDataSchema` in place of `formDataSchema`. |
| `systemConfiguration` (required) | `Partial<SystemConfiguration>` | See [System configuration](#system-configuration). |
| `viewData` | `Record<string, unknown> \| null` | The data to display. |
| `supplementalData` | `Record<string, unknown> \| null` | Read-only data referenced by view model conditions. |

Views support element change bindings with `onInit` and `always` triggers. Control actions and `onChange` triggers are form-only.

## System configuration

| Property | Type | Default | Description |
| --- | --- | --- | --- |
| `languageCode` (required) | `string` | | Language used to resolve translatable labels, for example `en` or `es`. |
| `logLevel` | `'Error' \| 'Warn' \| 'Debug' \| 'Trace'` | `'Warn'` | Minimum level written by the logger. |
| `enableFormDataValidation` | `boolean` | `false` | Attaches the registered validators to every control. |
| `enableFormDataCleanup` | `boolean` | `true` | Removes `null`, `undefined`, and empty strings from the submitted data. |

## Form definition

```ts
interface FormDefinition {
  formDataSchema: JsonSchema;
  uiSchema: UiSchema;
  viewModelSchema?: ViewModelSchema;
  supplementalDataSchema?: JsonSchema;
}
```

Every schema is validated on initialization. An invalid schema throws a `SchemaValidationError`.

### Data schema

A JSON Schema Draft-07 object schema. Supported features include `type` (including type arrays such as `["string", "null"]`), `required`, `properties`, `items`, `$ref` with `definitions`, and the standard validation keywords. `enum` values can be paired with `enumNames` labels.

Each primitive property and each array becomes a control. Object properties group their nested properties and are addressed with dotted property IDs.

### UI schema

The UI schema is a single root element. Layouts nest further elements.

```ts
type UiSchema = LayoutElement | ControlElement | ContentElement;

interface LayoutElement {
  elementType: 'layout';
  layoutSelector: string;
  elements: UiSchema[];
  options?: Record<string, unknown>;
}

interface ControlElement {
  elementType: 'control';
  controlId: string; // property ID in the data schema
  controlSelector: string;
  options?: Record<string, unknown>;
}

interface ContentElement {
  elementType: 'content';
  contentSelector: string;
  options?: Record<string, unknown>;
}
```

`options` are defined by each registered element and validated against that element's `optionsSchema`.

### View model schema

The view model attaches bindings to controls. Each binding runs a rule: a **trigger** decides when the rule is evaluated, and a **condition** decides whether it applies.

```ts
const viewModelSchema: ViewModelSchema = {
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
};
```

**Triggers**

| Event | Evaluated |
| --- | --- |
| `onInit` | Once, after every control is ready. |
| `onChange` | Whenever a field in `watchFields` changes. Forms only. |
| `always` | Once on init and whenever a field in `watchFields` changes. |

**Conditions**

A simple condition compares a property to a value:

```ts
{ propertyId: 'age', operator: 'gte', value: 18 }
```

| Operator | Meaning |
| --- | --- |
| `eq`, `ne` | Equal, not equal. |
| `gt`, `gte`, `lt`, `lte` | Numeric comparison. |
| `rgx` | The string value matches the regular expression in `value`. |
| `in`, `nin` | The array of primitives contains any, or none, of the values in `value` (a primitive or an array of primitives). |

Conditions combine with `{ allOf: [...] }`, `{ anyOf: [...] }`, and `{ not: ... }`. Use `{ const: true }` for a rule that always applies.

A `propertyId` is resolved from the form or view data first, then from the supplemental data.

**Control actions** (forms only) run when the condition is met:

| Action | Payload | Effect |
| --- | --- | --- |
| `setValue` | `{ value }` | Sets the control value. |
| `clearValue` | | Clears the control value. |
| `copyValue` | `{ controlId }` | Copies the value of another control. |
| `disableControl` | | Disables the control. |
| `enableControl` | | Enables the control. |

**Element changes** are named signals delivered to the bound element on every evaluation, with `conditionMet` set to `true` or `false`. The element decides how to respond. The core defines no change names; element libraries do. For example, the kit handles `hidden`, `disabled`, `loadChoices`, and `valueChanged`.

## Custom elements

Every element rendered by the core is a component you register. Extend the matching base class, declare a static selector, and provide the component through its injection token.

| Element | Base class | Static selector | Token |
| --- | --- | --- | --- |
| Layout | `AbstractCustomLayout` | `layoutSelector` | `CUSTOM_LAYOUTS_TOKENS` |
| Content | `AbstractCustomContent` | `contentSelector` | `CUSTOM_CONTENTS_TOKENS` |
| Form control | `AbstractCustomFormControl` | `controlSelector` | `CUSTOM_FORM_CONTROLS_TOKENS` |
| View control | `AbstractCustomViewControl` | `controlSelector` | `CUSTOM_VIEW_CONTROLS_TOKENS` |

```ts
import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { AbstractCustomFormControl, JsonSchema } from '@macrdona/json-schema-renderer-core';

@Component({
  selector: 'app-rating',
  template: `
    @for (star of stars(); track star) {
      <button type="button" [attr.aria-pressed]="controlValue() === star" (click)="select(star)">
        {{ star }}
      </button>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Rating extends AbstractCustomFormControl {
  static readonly controlSelector = 'rating';

  readonly optionsSchema: JsonSchema = {
    type: 'object',
    properties: { max: { type: 'integer', minimum: 1 } },
  };

  protected readonly stars = computed(() => {
    const max = (this.uiElement().options?.['max'] as number | undefined) ?? 5;
    return Array.from({ length: max }, (_, index) => index + 1);
  });

  protected select(value: number): void {
    const controlId = this.uiElement().controlId;
    this.formDataApi.markAsDirty(controlId);
    this.formDataApi.updateValue(controlId, value);
  }
}
```

```ts
providers: [{ provide: CUSTOM_FORM_CONTROLS_TOKENS, useValue: Rating, multi: true }];
```

- Form controls expose `controlValue`, `controlErrors`, and `controlEvents$`, kept in sync with the form. Set `overrideStateManagement` to `true` to manage state yourself.
- Form and view controls mark themselves ready in `ngAfterViewInit`. If you override it, call `super.ngAfterViewInit()` or the ready event never emits.
- Use the `translate` pipe (`TranslatePipe`) to display translatable options: `{{ label | translate: languageCode() }}`.

## Public APIs

Inside a custom element, or any component rendered within a form or view, inject these services to interact with the current instance.

| Service | Scope | Purpose |
| --- | --- | --- |
| `FormDataApi` | Form | Read and update values, array items, status, and errors. Subscribe to control events. |
| `ViewDataApi` | View | Read view data values. |
| `SchemaApi` | Form, view | Read the data schema and property schemas. Validate element options. |
| `ElementChangeApi` | Form, view | Observe element change events. |
| `ControlReadyApi` | Form, view | Mark a control as ready. |
| `SystemConfigurationApi` | Form, view | Read the instance ID, language code, and log level. |
| `LoggerApi` | Form, view | Log at the configured level. |
| `SchemaUtils` | Root | Resolve, dereference, and parse values against schemas. |

Each form and view provides its own instances, so several renders on one page never share state.

## Validation

Validators run only when `enableFormDataValidation` is `true`. Register them through `CUSTOM_VALIDATORS_TOKENS`. Every validator is attached to every control and decides from the property schema whether it applies.

```ts
import {
  CUSTOM_VALIDATORS_TOKENS,
  CustomValidationError,
  CustomValidatorToken,
} from '@macrdona/json-schema-renderer-core';

const noWhitespace: CustomValidatorToken = {
  validatorName: 'noWhitespace',
  func: ({ schema }) => (value) =>
    schema.type === 'string' && typeof value === 'string' && /\s/.test(value)
      ? new CustomValidationError('noWhitespace', {
          type: 'TranslationKey',
          translation: 'errors.noWhitespace',
        })
      : null,
};

providers: [{ provide: CUSTOM_VALIDATORS_TOKENS, useValue: noWhitespace, multi: true }];
```

Server-side errors are applied through the `externalErrors` input:

```ts
externalErrors = signal<ExternalValidationErrors | null>({
  errors: [
    {
      controlId: 'email',
      error: new CustomValidationError('taken', {
        type: 'TranslationKey',
        translation: 'errors.emailTaken',
      }),
    },
  ],
});
```

## Localization

Labels and messages are `Translatable` values:

```ts
// Resolved by the translation service, for example through a translation library.
{ type: 'TranslationKey', translation: 'profile.name' }

// Resolved from the entry matching the configured language code.
{ type: 'TranslationObject', translation: { en: 'Name', es: 'Nombre' } }
```

The default `TranslationService` returns translation keys unchanged. To integrate a translation library, provide your own implementation:

```ts
@Injectable({ providedIn: 'root' })
export class AppTranslationService extends TranslationService {
  resolve(translatable: Translatable, languageCode: string): string {
    // resolve with your translation library
  }
}

providers: [{ provide: TranslationService, useExisting: AppTranslationService }];
```

## Errors

All library errors extend `JsonSchemaRendererCoreError` and their messages are prefixed with `[json-schema-renderer]`.

| Error | Thrown when |
| --- | --- |
| `SchemaValidationError` | A schema, or an element's options, does not conform to its meta-schema. |
| `JsonSchemaParserError` | Initial data cannot be parsed against the data schema. |
| `JsonSchemaPropertyError` | A property cannot be resolved in the schema. |
| `JsonSchemaRefResolutionError` | A `$ref` cannot be resolved. |
| `JsonSchemaTypeError` | A property has an unsupported or incompatible type. |
| `InvalidPropertyIdError` | A property ID is not a valid dotted path. |
| `MissingControlError` | A control element references a property that is not a form control. |
