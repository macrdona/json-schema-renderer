A single checkbox with a label, built on Bootstrap's `.form-check` and `.form-check-input`, for one independent yes/no choice.

## Markup

```html
<div class="form-check">
  <input class="form-check-input" type="checkbox" id="terms">
  <label class="form-check-label" for="terms">I accept the terms of service</label>
</div>
```

Indeterminate is set in script only (`input.indeterminate = true`); it is not an HTML attribute. Invalid: add `is-invalid` and `aria-invalid="true"` to the input and place `<div class="invalid-feedback">` inside the same `.form-check`.

## You provide

- A unique `id` and `<label for>`; the whole label text is clickable.
- Labels that read as a statement the user agrees with ("Email me product updates"), in sentence case.
- Optional help text in `.form-text.mt-0`, inside the `.form-check` so it aligns with the label.

## Appearance

18px box, `radius-sm`, edge `border-strong` (3:1 or more on every surface), checked fill `primary` with an `on-primary` mark that flips to dark in the dark theme. Focus is a solid 2px `focus-ring` outline offset 2px. Disabled drops to 50% and the label turns `ink-muted`.

## Do

- Use a checkbox for choices that save only when the form is submitted; for settings that apply immediately, use a switch.
- Use `CheckboxGroup` when there are several related options.

## Don't

- Don't use a checkbox for mutually exclusive options; use `RadioGroup`.
- Don't phrase labels as negatives ("Don't send me emails").
