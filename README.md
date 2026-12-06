# JSON Schema Renderer

JSON Schema Renderer is a pair of Angular libraries that render **Forms** and **Views** from JSON. Instead of writing a component per screen, you describe the data, the layout, and the behavior as schemas. The renderer turns them into a working Angular Reactive Form or a read-only display.

## Why JSON Schema Renderer

Applications with many forms tend to repeat the same work on every screen: wiring inputs to a form model, adding validation, showing and hiding fields, and loading dropdown options. JSON Schema Renderer moves that work into data.

- **Screens become definitions.** A form is a JSON object that can be stored, versioned, or served from a backend, so new screens do not need new components.
- **Your components, your design system.** The renderer ships no visual components. It renders the components you register, so every form looks like the rest of your application.
- **Behavior without glue code.** Rules such as "hide this field until a country is selected" or "clear this value when another one changes" are declared in the definition and evaluated for you.
- **Built on Angular.** Forms are standard Angular Reactive Forms, and components are standalone Angular components using signals.

## Packages

| Package | What it is |
| --- | --- |
| [`@macrdona/json-schema-renderer-core`](src/json-schema-renderer-core/README.md) | The engine. It validates the schemas, builds the Form, runs the behavior rules, and renders the Elements you register. |
| [`@macrdona/json-schema-renderer-kit`](src/json-schema-renderer-kit/README.md) | An optional companion. It adds the standard JSON Schema validators and base classes that make building accessible Elements quicker. |

```mermaid
flowchart LR
    subgraph App[Your app]
        AE[Your Elements]
    end
    subgraph Kit[json-schema-renderer-kit]
        KA[Base classes]
        KV[Validators]
        KD[Data sources]
    end
    subgraph Core[json-schema-renderer-core]
        R[Form / View]
        Reg[Registry]
        VM[VM engine]
    end
    App -->|Definition + data| R
    AE -->|extend| KA
    KA --> KD
    AE -->|registered in| Reg
    KV -->|registered in| Reg
    R --> Reg
    R --> VM
```

## A quick look

A Form Definition describes what the data is, how it is laid out, and how it behaves:

```ts
const definition: FormDefinition = {
  formDataSchema: {
    type: 'object',
    required: ['country'],
    properties: {
      country: { type: 'string', enum: ['US', 'CA'], enumNames: ['United States', 'Canada'] },
      region: { type: 'string' },
    },
  },
  uiSchema: {
    elementType: 'layout',
    layoutSelector: 'column-layout',
    elements: [
      {
        elementType: 'control',
        controlId: 'country',
        controlSelector: 'dropdown',
        options: { choicesSource: 'enum' },
      },
      { elementType: 'control', controlId: 'region', controlSelector: 'text-input' },
    ],
  },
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
        ],
      },
    ],
  },
};
```

The application hands it to the renderer:

```html
<json-schema-form [formDefinition]="definition" [systemConfiguration]="{ languageCode: 'en' }" />
```

`column-layout`, `dropdown`, and `text-input` are selectors. They name components your application registers, and `options` are whatever those components accept, so the same definition can render with any design system.

## Domain definitions

The rest of this document, and the code, use these terms.

- **Form**: an Angular Reactive Form that holds the data state of a render, tracks data changes, and runs client-side validation.
- **View**: a read-only render. It renders like a Form, but without change tracking or validation.
- **JSON Schema**: a [Draft-07](https://json-schema.org/draft-07/json-schema-release-notes) schema that describes the data used to render a Form or View.
- **UI (User Interface) Schema**: describes how the data is rendered to the user, as a tree of Elements.
  - **Element**: any UI component supported by the renderer: a Layout, a Control, or Content.
  - **Layout**: an Element that organizes how its child Elements are rendered.
  - **Control**: an Element that binds to a data value and displays it to the user.
  - **Content**: an Element that renders static information to the user.
- **VM (View Model) Schema**: describes how the Form or View behaves, for example hiding or disabling fields.
  - **Control Action**: performs an operation on the Form. The core defines the complete set of actions, so no consumer implementation is required.
  - **Element Change**: broadcasts a named change signal to the bound Element. The Element decides how to respond.
- **Supplemental Data**: read-only data whose properties can be referenced by VM Schema conditions.
- **Form Data**: the data mapped to the Form.
- **View Data**: the data displayed by a View.
- **Form Definition** / **View Definition**: the object handed to the renderer. It bundles the JSON Schema, the UI Schema, and the optional VM Schema and Supplemental Data Schema.

## How it works

### A definition describes the render

Every render starts from a Form Definition or View Definition. The JSON Schema says _what_ the data is, the UI Schema says _how_ it is laid out, and the VM Schema says _how it behaves_. Dotted lines are optional.

```mermaid
flowchart LR
    FD["Form / View Definition"]
    FD --> DS[JSON Schema]
    FD --> UI[UI Schema]
    FD -.-> VM[VM Schema]
    FD -.-> SDS[Supplemental Data Schema]
    UI --> EL[Elements]
    EL --> L[Layout]
    EL --> C[Control]
    EL --> CT[Content]
    L -->|contains| EL
    VM --> CA[Control Action]
    VM --> EC[Element Change]
```

Each Element in the UI Schema names a **selector**. The core resolves each selector against the registered Elements. A definition never references a component directly, so the component behind a selector is always the one your application chose.

### The render lifecycle

`<json-schema-form>` renders a Form and `<json-schema-view>` renders a View. Both follow the same lifecycle:

```mermaid
sequenceDiagram
    participant App as Your app
    participant R as Form / View
    participant Reg as Element registry
    participant E as Elements
    App->>R: Definition + data
    R->>R: Validate schemas
    R->>R: Build Form from JSON Schema
    R->>Reg: Resolve selectors
    Reg-->>R: Components
    R->>E: Render UI Schema
    E-->>R: Controls ready
    R->>R: Start VM bindings
    R-->>App: formReady / viewReady
```

Each Form and View owns its own state, so several can live on the same page without interfering. When the user is done, the Form validates its Controls and returns either the Form Data or the validation errors.

### Behavior comes from the VM Schema

The VM Schema attaches bindings to Controls. A binding has a trigger (on init, or when watched fields change) and a condition evaluated against the Form Data, View Data, or Supplemental Data.

```mermaid
flowchart TD
    T[Trigger fires] --> Eval[Evaluate condition]
    Eval --> Type{Binding type}
    Type -->|Control Action| Met{Condition met?}
    Met -->|yes| Update[Update Form]
    Met -->|no| Skip[No change]
    Type -->|Element Change| Notify[Notify element]
    Notify --> React[Element reacts]
```

Control Actions are handled entirely by the core: setting, clearing, or copying a value, and enabling or disabling a Control. Element Changes are delegated to the Element, which is how an Element implements behaviors such as hiding itself or reloading its options.

### Registering what gets rendered

The core renders only what the application registers. Elements, validators, and translation are all provided through Angular dependency injection, alongside the rest of your application's providers. Elements can extend the core base classes directly, or the kit base classes to get labels, accessibility attributes, and hidden and disabled handling built in.

## Getting started

1. Install the core, and optionally the kit:

   ```bash
   npm install @macrdona/json-schema-renderer-core @macrdona/json-schema-renderer-kit
   ```

2. Build and register the Elements your definitions use. The [core README](src/json-schema-renderer-core/README.md#building-elements) walks through a first Element.
3. Render a definition with `<json-schema-form>` or `<json-schema-view>`.

The [demo application](src/json-schema-renderer-demo) shows a complete setup, with sample Elements for common layouts, content, and controls built on the kit.

## Where to go next

- [Core README](src/json-schema-renderer-core/README.md): rendering Forms and Views, writing definitions, and building Elements.
- [Kit README](src/json-schema-renderer-kit/README.md): validators, choice data sources, and the kit base classes.
- [Development Setup](docs/Development%20Setup.md): setting up the development environment to contribute.

## Repository structure

```
.
├── design-system/                     # Bootstrap theme and guidelines used by the demo
├── docs/                              # Development setup and contributor guides
└── src/
    ├── json-schema-renderer-core/     # Core library
    ├── json-schema-renderer-kit/      # Kit library
    └── json-schema-renderer-demo/     # Demo application and sample Elements
```

## License

[MIT](LICENSE)
