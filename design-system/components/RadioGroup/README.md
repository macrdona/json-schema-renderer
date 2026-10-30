A set of radio buttons in a `<fieldset>` where exactly one option can be chosen, built on Bootstrap's `.form-check` with `type="radio"`.

## Markup

```html
<fieldset>
  <legend class="form-label">Delivery speed</legend>
  <div class="form-check">
    <input class="form-check-input" type="radio" name="speed" id="speed-std" checked>
    <label class="form-check-label" for="speed-std">Standard</label>
  </div>
  <div class="form-check">
    <input class="form-check-input" type="radio" name="speed" id="speed-exp">
    <label class="form-check-label" for="speed-exp">Express</label>
  </div>
</fieldset>
```

Use `form-check-inline` on each `.form-check` for a horizontal row (two or three short options only). For an error, add `is-invalid` and `aria-invalid="true"` to every radio in the group and put one `<div class="invalid-feedback">` inside the last `.form-check`.

## You provide

- A `<fieldset>` with a `<legend class="form-label">` that names the question.
- One shared `name` for the group, a unique `id` per radio, and a matching `<label for>`.
- A default selection when one choice is the sensible default; otherwise leave none checked and make the group required.

## Appearance

18px circle, edge `border-strong`, selected fill `primary` with an `on-primary` dot. Option descriptions use `.form-text.mt-0` inside the `.form-check`. Focus is a solid 2px `focus-ring` outline. Stack options vertically by default; spacing between options is `.375rem`.

## Do

- Keep to 2 to 6 options; past that, use `Dropdown`.
- Put the most common option first.
- Explain a disabled option in its description.

## Don't

- Don't use radios to turn a single setting on or off; use `Checkbox`.
- Don't leave out the legend.
