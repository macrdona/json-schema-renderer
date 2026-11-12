# json-schema-renderer-core

Angular library for rendering forms from JSON Schema definitions.

This README describes the standards the library follows. They are based on the structure, tooling, and testing setup of the JSON-Schema-Forms repository.

For environment setup, see [Development Setup](docs/Development%20Setup.md).

---

## Branches & Commits

All branches must be named `feature/STR-<story-number>` or `bugfix/STR-<story-number>`, depdending on the type of story. 

Commits must be written in the following format `"STR-<story-number> - <brief description>"`

---

## Domain Definitions
- **Form** - is an angular reactive form that hold the data state of a form, keeps track of data changes, as well as client-side data validation. 
- **View** - is a read-only render, which renders similarly to forms but there is not data change tracking or data validation. 
- **JSON Schema** - this is a JSON schema that follows the [Draft-07](https://json-schema.org/draft-07/json-schema-release-notes) standard and describes the data being used to render the form or view. 
- **UI (User Interface) Schema** - this is a JSON schema that follows the [Draft-07](https://json-schema.org/draft-07/json-schema-release-notes) standard and describes how the data is rendered to a user. 
	- **Element** - is the abstract word that represents every UI component supported by this framework (i.e. layout, control, and content)
	- **Layout** - a layout in the UI schema represents a UI component that organizes how elements are rendered. 
	- **Control** - a control in the UI schema represent a UI component that bind to a data value and displays it to the user. 
	- **Content** - content in the UI schema represents a UI component that renders some static information to the user. 
- **VM (View Model) Schema**  - this is a JSON schema that follows the [Draft-07](https://json-schema.org/draft-07/json-schema-release-notes) standard and described how the form / view behaves. This includes for example: hiding fields, disabling fields...
	- **Control Action** - performs an operation on the Angular reactive form. The core defines the complete set of valid actions. No consumer implementation is required.
	- **Element Change**  - broadcasts a named change signal to the bound element via an observable; the element component decides how to respond.
- **Supplemental Data**  - supplemental data is a json object whose properties are referenced by the VM Schema to resolve conditions. 
- **Form Data** - form data is a json object whose data is mapped to the angular reactive form.
- **View Data** - view data is a json object whose data used for read-only renders. 
- **Form Definition** - form definition is an object that a consumer passes to the main component of the library, which is composed of: data json schema, supplemental data json schema, ui schema, and view model schema. 
- **View Definition** - view definition is an object that a consumer passes to the main component of the library, which is composed of: data json schema, supplemental data json schema, ui schema, and view model schema. 

---

## Library Standards

### TypeScript

- Use strict type checking.
- Prefer type inference when the type is obvious.
- Avoid `any`; use `unknown` when the type is uncertain.

### Angular

- Use standalone components. Do **not** set `standalone: true`; it is the default in Angular v20+.
- Set `changeDetection: ChangeDetectionStrategy.OnPush` on every component.
- Use `input()` / `output()` functions instead of `@Input` / `@Output` decorators.
- Use signals for local state and `computed()` for derived state. Use `set` / `update`, never `mutate`.
- Put host bindings in the `host` object of `@Component` / `@Directive`; do not use `@HostBinding` / `@HostListener`.
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`.
- Use `class` and `style` bindings instead of `ngClass` and `ngStyle`.
- Prefer Reactive Forms over template-driven forms.
- Keep templates simple; move logic into the component or a service.
- Use the `async` pipe for observables in templates.
- Use paths relative to the component `.ts` file for external templates and styles.
- Use `NgOptimizedImage` for static images (not for inline base64 images).

### Accessibility

- All UI must pass AXE checks.
- All UI must meet WCAG AA, including focus management, color contrast, and ARIA attributes.

### Errors and Logging

- Throw typed errors defined under instead of generic `Error` where a specific case exists.
- Prefix library error messages with the library signature `[json-schema-renderer]`.
- Log through `logger` service, never `console.*` directly.

### Constants & Enums
- Do not hardcode strings. Always use constants or enums to represent values. 

### Formatting

Formatting is enforced by Prettier (checked in CI):

```json
{
  "printWidth": 100,
  "singleQuote": true,
  "overrides": [{ "files": "*.html", "options": { "parser": "angular" } }]
}
```

```bash
npm run format:check
```

```bash
npm run format:fix
```

---

## Abstraction Through Services

All logic lives in services. Components and custom elements stay thin: they read inputs, call services, and render. Consumers never touch the internal services directly; they go through a small set of **public API services** that delegate to the internal ones.

### Internal services vs. public APIs

| Kind | Naming | Exported from `public-api.ts` | Purpose |
| --- | --- | --- | --- |
| Internal service | `*Service` | No | Owns state and logic. Can change freely between releases. |
| Public API | `*Api` | Yes | Stable, narrow surface for consumers and custom elements. Delegates to internal services. |

A public API exposes only what consumers need and forwards each call to the internal service.

Internal-only operations are **not** surfaced on the API, so consumers cannot put the form into an invalid state.

### Service scoping

- **Scoped services** use `@Injectable()` (no `providedIn`) and are listed in the `providers` array of the root component. Each root component gets its own instances, so multiple forms/views on one page never share state.
- **Stateless or app-wide services** use `@Injectable({ providedIn: 'root' })`.

---

## File Structure

```
lib/
├── domain/                         # Models and services (no UI)
│   ├── index.ts
│   ├── models/
│   │   ├── index.ts
│   │   └── json-schema.ts
│   └── services/
│       ├── index.ts
│       └── form-service/
│           ├── form-service.ts
│           └── form-service.spec.ts
└── ui/                             # Components, pipes, and other UI files
    ├── index.ts
    └── components/
        ├── index.ts
        └── json-schema-form/
            ├── json-schema-form.ts
            ├── json-schema-form.html
            ├── json-schema-form.scss
            └── json-schema-form.spec.ts
```

- **`domain/`** holds models and services. **`ui/`** holds components, pipes, and other UI files.
- A class and its test live together in their own folder (`form-service.ts` + `form-service.spec.ts`).
- Every folder has an `index.ts`, except the folder holding a class and its test.

---

## Tech Stack

| Area | Technology |
| --- | --- |
| Language | TypeScript ~5.9 (strict) |
| Framework | Angular 21 (standalone components, signals, Reactive Forms) |
| Unit testing | Vitest 4 via `@angular/build:unit-test`, jsdom |
| Coverage | `@vitest/coverage-v8` |
| E2E / browser testing | Playwright |
| Runtime | Node 24, npm 11 |
| CI | GitHub Actions |

### Scripts

| Script | What it does |
| --- | --- |
| `npm start` | Serve the demo app |
| `npm run build` | Build all projects |
| `npm run build:core` | Build the core library |
| `npm run watch` | Rebuild on change (development config) |
| `npm run test:core` | Run core library unit tests |
| `npm run test:core:coverage` | Run core tests with coverage and enforce thresholds |
| `npm run test:all` | Run tests for every project |
| `npm run format:check` | Check formatting |
| `npm run format:fix` | Fix formatting |

---

## Testing Framework

Unit tests use **Vitest** through Angular's `@angular/build:unit-test` builder, with **jsdom** as the DOM environment and Angular's `TestBed` for dependency injection.

```bash
npm run test:core
```

```bash
npm run test:core:coverage
```

### CI pipeline

Runs on every push to `main` and every pull request, each job gated on the previous one:

1. **Format check**: `npm run format:check`
2. **Test**: `npm run build:core`, then `npm run test:core`
3. **Coverage**: `npm run test:core:coverage`, uploads the report as an artifact

### Test rules

- Test only **public** methods. Private methods are covered through the public methods that call them.
- One `describe` per public method under test.
- Import `NO_ERRORS_SCHEMA` and pass it to `TestBed`.
- No comments in test files.
- Every test follows **Arrange → Act → Assert**.
- Every test arranges everything it needs (mock return values, inputs, state). Do not rely on another test's setup.
- Mock dependencies as `Mocked<T>` objects built from `vi.fn()`, and provide them with `{ provide: Service, useValue: mock }`.
- Use `test.each` for data-driven cases.
- Use `fakeAsync` / `tick` for timers, delays, and debounces.

### Test class structure

```ts
describe('ComponentTests', () => {
  let component: Component;
  let fixture: ComponentFixture<Component>;
  let service: Mocked<Service>;

  beforeEach(async () => {
    service = {
      getData: vi.fn(),
      submit: vi.fn(),
    } as unknown as Mocked<Service>;

    await TestBed.configureTestingModule({
      imports: [Component],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [{ provide: Service, useValue: service }],
    }).compileComponents();

    fixture = TestBed.createComponent(Component);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('method', () => {
    it('test case', () => {
      // Arrange
      // Act
      // Assert
    });

    test.each([{ data: 'input', expected: 'output' }])('test cases', ({ data, expected }) => {
      // Arrange
      // Act
      // Assert
    });

    it('test case involving an observable', async () => {
      const mockData = [{ id: 1 }];
      service.getData.mockReturnValue(of(mockData));

      const data = await firstValueFrom(component.data$);

      expect(data).toEqual(mockData);
    });

    it('test case involving timers, delays, or debounces', fakeAsync(() => {
      const mockData = [{ id: 1 }];
      service.getData.mockReturnValue(of(mockData));

      fixture.detectChanges();
      tick();
      fixture.detectChanges();

      expect(component.data.length).toBe(1);
    }));
  });
});
```

> The `// Arrange / Act / Assert` markers above are for illustration only. Real test files contain no comments.

### Service test example

Public API services are tested by checking they delegate to the internal service:

```ts
describe('FormApi', () => {
  let service: FormApi;
  let formService: Mocked<FormService>;

  beforeEach(async () => {
    formService = {
      getValue: vi.fn(),
    } as unknown as Mocked<FormService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [FormApi, { provide: FormService, useValue: formService }],
    }).compileComponents();

    service = TestBed.inject(FormApi);
  });

  describe('getValue', () => {
    it('should delegate to FormService', () => {
      formService.getValue.mockReturnValue('John');

      const result = service.getValue('firstName');

      expect(result).toBe('John');
      expect(formService.getValue).toHaveBeenCalledWith('firstName');
    });
  });
});
```
