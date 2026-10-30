Two ways to pick from a list: a native select (`.form-select`) for form values, and Bootstrap's `.dropdown-menu` for actions and sort or filter choices.

## Select markup

```html
<label for="country" class="form-label">Country</label>
<select id="country" class="form-select">
  <option selected disabled>Choose a country</option>
  <option>Canada</option>
</select>
```

Invalid: add `is-invalid` and `aria-invalid="true"`, then `<div class="invalid-feedback">` after the select. Disabled uses the `disabled` attribute and gets `surface-sunken`.

## Menu markup

```html
<div class="dropdown">
  <button class="btn btn-outline-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">Sort by</button>
  <ul class="dropdown-menu">
    <li><h6 class="dropdown-header">Sort by</h6></li>
    <li><a class="dropdown-item active" href="#" aria-current="true">Newest first</a></li>
    <li><a class="dropdown-item" href="#">Oldest first</a></li>
  </ul>
</div>
```

The menu opens with Bootstrap's JavaScript (`bootstrap.bundle.js`, which includes Popper); this system ships only the styling. The preview uses a few lines of script instead so it needs no JavaScript bundle.

## You provide

- For a select: a label, a unique `id`, and a first `disabled selected` option when no default exists.
- For a menu: a toggle button with `aria-expanded`, the Bootstrap JS bundle, and `aria-current` on the selected item.

## Appearance

Select: same fill, edge, radius and focus ring as `TextInput`, with a caret drawn in `ink` (swapped for the dark theme). Menu: `surface-raised`, `border`, `radius-lg`, `shadow-md`; hover `surface-sunken`; the active item is `primary` with `on-primary` text.

## Do

- Use a select for 5 to 15 options; use `RadioGroup` for fewer and a searchable control for more.
- Keep menu items to 7 or fewer, each a short verb phrase or value.

## Don't

- Don't put the select's instruction in the placeholder option as the only label.
- Don't use a menu for navigation between pages; use a nav.
