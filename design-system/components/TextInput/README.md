Single-line text field with a visible label, optional help text and an inline validation message, built on Bootstrap's `.form-control`. The same styling covers `type="email"`, `tel`, `number`, `password`, `search` and `<textarea>`.

## Markup

```html
<label for="name" class="form-label">Full name</label>
<input id="name" type="text" class="form-control" aria-describedby="name-help">
<div id="name-help" class="form-text">As it appears on your ID.</div>
```

Invalid: add `is-invalid` and `aria-invalid="true"` to the input and put `<div class="invalid-feedback">` right after it (Bootstrap shows it only next to `.is-invalid`). Valid works the same with `is-valid` and `.valid-feedback`.

## You provide

- A unique `id` and a matching `<label for>`. Every field has a visible label; a placeholder is never the label.
- `aria-describedby` pointing at the help or feedback element.
- The right `type`, `autocomplete` and `inputmode` for the data.
- Wrap fields in a Bootstrap grid (`row g-4`) or stack them with `mb-3`.

## Appearance

Fill `surface-raised`, edge `border-strong` (meets 3:1 on every surface in both themes), radius `radius-md`, text `ink`, placeholder `ink-muted`. Hover darkens the edge to `ink`. Focus draws a solid 2px `focus-ring` outline. Disabled and read-only fields sit on `surface-sunken`. Invalid shows a `danger` edge plus an icon plus a message, so color is never the only signal.

## Do

- Write help text as one short sentence; write error text as what to do next ("Enter a 10-digit phone number.").
- Use `input-group` for a fixed prefix or suffix such as `$` or `.com`.
- Use `form-control-sm` only inside dense tables and toolbars.

## Don't

- Don't use `ink-muted` placeholder text for anything the user must read after typing.
- Don't hide the label with `visually-hidden` unless the field sits in a table column that already names it.
- Don't signal an error with the red border alone.
