# JSON Schema Renderer

JSON Schema Renderer is a pair of Angular libraries that render **Forms** and **Views** from JSON. Instead of writing a component per screen, you describe the data, the layout, and the behavior as schemas. The renderer turns them into a working Angular Reactive Form or a read-only display.

This repository contains two libraries:

- **`json-schema-renderer-core`**: the engine. It reads the schemas, builds the Form, runs the behavior rules, and renders whatever Elements are registered. It ships no visual components of its own.
- **`json-schema-renderer-kit`**: validators and abstract bases for building Elements. It ships no visual components.

```mermaid
flowchart LR
    App[Your app]
    subgraph Kit[json-schema-renderer-kit]
        KA[Abstract bases]
        KV[Validators]
        KD[Data sources]
    end
    subgraph Core[json-schema-renderer-core]
        R[Form / View]
        Reg[Element registry]
        VM[VM engine]
    end
    App -->|Definition + data| R
    App -->|registers| Kit
    KA -->|used to build| Reg
    KA --> KD
    KV -->|registered in| Reg
    R --> Reg
    R --> VM
```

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

Each Element in the UI Schema names a **selector**, such as `text-input` or `column-layout`. The core resolves each selector against the registered Elements. A definition never references a component directly, so the component behind a selector comes from the application that registers it.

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

Control Actions are handled entirely by the core: setting, clearing, or copying a value, and enabling or disabling a Control. Element Changes are delegated to the Element, which is how a component built on the kit bases implements behaviors such as hiding a Control or reloading a choice control's options.

### Registering what gets rendered

The core renders only what the application registers. Elements and translation are provided through Angular dependency injection. The kit registers its validators with a single call, and the application registers its own Elements beside them:

```ts
providers: [
  ...provideJsonSchemaRendererKit(),

  { provide: CUSTOM_LAYOUTS_TOKENS, useValue: MyLayout, multi: true },
  { provide: CUSTOM_CONTENTS_TOKENS, useValue: MyContent, multi: true },
  { provide: CUSTOM_FORM_CONTROLS_TOKENS, useValue: MyFormControl, multi: true },
  { provide: CUSTOM_VIEW_CONTROLS_TOKENS, useValue: MyViewControl, multi: true },
  { provide: CUSTOM_VALIDATORS_TOKENS, useValue: myValidator, multi: true },
  { provide: TranslationService, useClass: MyTranslationService },
];
```

Custom Elements extend a base class from the core and declare the selector they answer to.

## Where to go next

- [Core README](src/json-schema-renderer-core/README.md): schema reference, public APIs, and how to build custom Elements.
- [Kit README](src/json-schema-renderer-kit/README.md): validators, data sources, and the abstract bases for custom Elements.
- [Development Setup](docs/Development%20Setup.md): setting up the development environment.

## Repository structure

```
.
├── design-system/                     # Bootstrap theme and guidelines used by the demo
├── docs/                              # Development setup and contributor guides
└── src/
    ├── json-schema-renderer-core/     # Core library
    ├── json-schema-renderer-kit/      # Validators and abstract bases
    └── json-schema-renderer-demo/     # Demo application and sample Elements
```
