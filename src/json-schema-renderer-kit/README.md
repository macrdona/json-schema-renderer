# @macrdona/json-schema-renderer-kit

A ready-to-use component set for [`@macrdona/json-schema-renderer-core`](../json-schema-renderer-core/README.md). It provides Bootstrap 5 layouts, content blocks, form controls, view controls, and JSON Schema validators, registered with a single provider call.

## Installation

```bash
npm install @macrdona/json-schema-renderer-core @macrdona/json-schema-renderer-kit bootstrap
```

Peer dependencies: `@angular/core`, `@angular/common`, `@angular/forms` (^22.2), `@macrdona/json-schema-renderer-core`, and `bootstrap` (^5.3.8).

## Setup

Register the kit in your application providers:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideJsonSchemaRendererKit } from '@macrdona/json-schema-renderer-kit';

export const appConfig: ApplicationConfig = {
  providers: [...provideJsonSchemaRendererKit()],
};
```

Include the Bootstrap stylesheet, for example in `angular.json`:

```json
"styles": ["node_modules/bootstrap/dist/css/bootstrap.min.css", "src/styles.scss"]
```

The components use standard Bootstrap classes, so any Bootstrap 5.3 theme applies. The repository's [design system](../../design-system/README.md) is an optional theme built for the kit.

## Example

```ts
const definition: FormDefinition = {
  formDataSchema: {
    type: 'object',
    required: ['name', 'plan'],
    properties: {
      name: { type: 'string', minLength: 2 },
      plan: { type: 'string', enum: ['starter', 'growth'], enumNames: ['Starter', 'Growth'] },
      newsletter: { type: 'boolean' },
    },
  },
  uiSchema: {
    elementType: 'layout',
    layoutSelector: 'column-layout',
    elements: [
      {
        elementType: 'content',
        contentSelector: 'headings',
        options: { level: 2, text: { type: 'TranslationObject', translation: { en: 'Sign up' } } },
      },
      {
        elementType: 'control',
        controlId: 'name',
        controlSelector: 'text-input',
        options: { label: { type: 'TranslationObject', translation: { en: 'Full name' } } },
      },
      {
        elementType: 'control',
        controlId: 'plan',
        controlSelector: 'radio-group',
        options: {
          label: { type: 'TranslationObject', translation: { en: 'Plan' } },
          choicesSource: 'enum',
        },
      },
      {
        elementType: 'control',
        controlId: 'newsletter',
        controlSelector: 'checkbox',
        options: { label: { type: 'TranslationObject', translation: { en: 'Email me updates' } } },
      },
    ],
  },
};
```

```html
<json-schema-form
  [formDefinition]="definition"
  [systemConfiguration]="{ languageCode: 'en', enableFormDataValidation: true }"
/>
```

## Elements

Options marked _translatable_ accept a core `Translatable` value (`TranslationKey` or `TranslationObject`).

### Layouts

| Selector | Description | Options |
| --- | --- | --- |
| `column-layout` | Stacks child elements vertically. | `gap`: spacing from 0 to 5. Default 3. |
| `row-layout` | Places child elements side by side in a responsive row. | `gutter`: spacing from 0 to 5. Default 3. |

Kit layouts follow the `hidden` state of their children: a layout hides itself when every child control or nested layout is hidden.

### Content

| Selector | Description | Options |
| --- | --- | --- |
| `headings` | A heading. | `text` (required, translatable), `level`: 1 to 6. Default 2. |
| `paragraph` | A paragraph of text. | `text` (required, translatable). |
| `bullet-list` | An unordered list. | `items` (required): one or more translatable items. |
| `banner` | A highlighted message with an icon. | `title` and `message` (required, translatable), `variant`: `info`, `warning`, `success`, or `danger`. Default `info`. |
| `status-icon` | A status icon with a short message. | `kind`: `info`, `warning`, `success`, or `error`. Default `info`. `message` (translatable). |

### Form controls

Every form control accepts `label` (translatable, defaults to the control ID) and `helpText` (translatable).

| Selector | Schema type | Additional options |
| --- | --- | --- |
| `text-input` | `string`, `number`, `integer` | `placeholder` (translatable), `type`: `text`, `number`, `email`, `tel`, or `url`. Default `text`. |
| `checkbox` | `boolean` | |
| `radio-group` | `string` | `choicesSource`: `async` or `enum`. Default `async`. |
| `checkbox-group` | `array` of `string` | `choicesSource`: `async` or `enum`. Default `async`. |
| `dropdown` | `string` | `placeholder` (translatable, the empty option label), `choicesSource`: `async`, `multi`, or `enum`. Default `async`. |
| `editable-table` | `array` of objects with primitive properties | `columns` (required): `{ propertyId, label, choices? }[]`. `caption` and `addRowLabel` (translatable). |

Editable table cells use an input that matches the column's schema type: text, number, checkbox, or a select when `choices` is set.

### View controls

Use these inside `<json-schema-view>`.

| Selector | Schema type | Options |
| --- | --- | --- |
| `read-only-card` | `object` | `fields` (required): `{ propertyId, label, monospace?, multiline?, span? }[]`, where `span` is `'2'` or `'all'`. `title` (translatable), `layout`: `columns` or `rows`, `columns`: 1 to 4, `actionLabel` (translatable), `actionHref`. |
| `read-only-table` | `array` of objects with primitive properties | `columns` (required): `{ propertyId, label, choices? }[]`. `caption` (translatable). |

A `JsonSchemaRendererKitError` is thrown when a control is bound to a property whose schema type it does not support.

## Choices and data sources

Radio groups, checkbox groups, and dropdowns load their choices from one source, selected by the `choicesSource` option:

| Source | Choices come from |
| --- | --- |
| `enum` | The property schema `enum` values, labeled by `enumNames` at the same index. |
| `async` | An observable registered once for the control. |
| `multi` | A function registered for the control, called with a parameter (typically another field's value) each time choices reload. Dropdown only. |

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

Kit elements respond to these view model element changes. Use the `ElementChange` constants to reference them.

| Change | Supported by | Effect |
| --- | --- | --- |
| `hidden` | Form controls, view controls | Hides the element while the condition is met, without destroying it. Hidden form controls are also disabled, so their values are excluded from validation and submit. |
| `disabled` | Form controls | Disables the control while the condition is met. |
| `loadChoices` | Dropdown (`multi`) | Loads choices using the current value of the payload `propertyId`. Pair with an `onInit` trigger to load from initial data. |
| `valueChanged` | Dropdown (`multi`) | Loads choices using the payload `value`, or the watched field's current value. |

A control stays disabled while any `hidden` or `disabled` change is active. Prefer these changes over the core `disableControl` and `enableControl` actions so the state stays consistent.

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

## Validators

`provideJsonSchemaRendererKit()` registers validators for the standard JSON Schema keywords. They run when the system configuration sets `enableFormDataValidation: true`.

| Group | Keywords |
| --- | --- |
| General | `type`, `required`, `enum`, `const` |
| String | `minLength`, `maxLength`, `pattern`, `format` |
| Number | `minimum`, `maximum`, `exclusiveMinimum`, `exclusiveMaximum`, `multipleOf` |
| Array | `minItems`, `maxItems`, `uniqueItems` |

Supported `format` values: `email`, `url`, `phone`, and `us-phone`.

Error messages are provided in English (`en`) and Spanish (`es`). The error `type` matches the keyword, available as `ValidationErrorType`. Each validator is also exported individually (for example `requiredValidator`) for use in a custom provider set.

## Building on the kit

To create elements that share the kit's behavior (labels, help text, `aria-describedby`, hidden and disabled handling, schema type checks), extend the kit base classes instead of the core ones:

| Base class | Use for |
| --- | --- |
| `AbstractKitSimpleFormControl` | Form controls bound to a single value. |
| `AbstractKitChoiceFormControl` | Form controls with `enum`, `async`, or `multi` choices. |
| `AbstractKitFormControl` | Form controls with custom value handling, such as tables. |
| `AbstractKitLayout` | Layouts that hide with their children. |

Register custom elements through the core injection tokens, alongside the kit providers. See [Custom elements](../json-schema-renderer-core/README.md#custom-elements) in the core README.
