A labeled set of related checkboxes in a `<fieldset>` where any number of options can be chosen, with an optional select-all parent.

## Markup

```html
<fieldset>
  <legend class="form-label">Notify me about</legend>
  <div class="form-check">
    <input class="form-check-input" type="checkbox" id="n-comments" name="notify" value="comments">
    <label class="form-check-label" for="n-comments">New comments</label>
  </div>
  <div class="form-check">
    <input class="form-check-input" type="checkbox" id="n-mentions" name="notify" value="mentions">
    <label class="form-check-label" for="n-mentions">Mentions</label>
  </div>
  <div class="form-text">Choose at least one.</div>
</fieldset>
```

For a select-all parent, put it first in a `.form-check` with `border-bottom pb-2 mb-2`, set its `indeterminate` property in script when only some children are checked, and exclude disabled children from the count (see the preview script). For an error, add `is-invalid` and `aria-invalid="true"` to every checkbox and one `<div class="invalid-feedback">` inside the last `.form-check`.

## You provide

- A `<fieldset>` with a `<legend class="form-label">`.
- A unique `id` per checkbox and a `name` shared by the group (use `name="notify"` with distinct `value`s so the form posts a list).
- The rule, as `.form-text` ("Choose at least one.") when a minimum applies.
- The select-all behavior in script; the stylesheet only draws the indeterminate state.

## Appearance

Same box, fill and focus treatment as `Checkbox`. Options stack with `.375rem` between them. Use `form-check-inline` only for two or three very short labels.

## Do

- Use sentence-case labels of one to four words.
- Keep a disabled option visible and explain why in the label.

## Don't

- Don't offer select-all for fewer than four options.
- Don't nest groups more than one level deep.
