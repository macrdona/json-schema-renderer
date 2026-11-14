# json-schema-renderer-core

Angular library for rendering forms from JSON Schema definitions.

For environment setup, see [Development Setup](docs/Development%20Setup.md).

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