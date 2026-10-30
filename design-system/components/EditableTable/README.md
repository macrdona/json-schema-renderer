A table whose cells are live form controls (text, select, number, checkbox), with the Add row and Remove actions built into the table itself, computed totals and inline cell validation.

## Markup

```html
<div class="table-card">
  <div class="table-responsive">
    <table class="table table-edit">
      <caption>Order line items. Edit any cell.</caption>
      <thead>
        <tr>
          <th scope="col">Item</th>
          <th scope="col" class="text-end" style="width:9.5rem">Qty</th>
          <th scope="col" style="width:4rem"><span class="visually-hidden">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><label class="visually-hidden" for="it-1">Item</label>
              <input id="it-1" class="form-control" type="text" value="Standing desk"></td>
          <td><label class="visually-hidden" for="q-1">Quantity</label>
              <input id="q-1" class="form-control text-end" type="number" min="1" value="2"></td>
          <td class="text-end">
            <button type="button" class="btn btn-outline-danger btn-sm btn-icon" aria-label="Remove row" title="Remove row">
              <svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2m-6 0 .6 10h6.8L14 6M8.5 9v4m3-4v4"/></svg>
            </button>
          </td>
        </tr>
      </tbody>
      <tbody class="table-add">
        <tr><td colspan="3">
          <button type="button" class="btn btn-add-row">
            <svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4.5v11M4.5 10h11"/></svg>Add row
          </button>
        </td></tr>
      </tbody>
    </table>
  </div>
</div>
```

`table-edit` sets the cell padding, aligns each column heading with the text inside its inputs, and centers checkboxes. The Add row button lives in its own `<tbody class="table-add">` as the last row, so it always stays below the data rows and inside the table's border. Remove is an icon button in the last cell of each row. Totals, adding and removing rows are your script's job; the preview shows one way to wire them.

## You provide

- A `<label class="visually-hidden" for>` in every cell, since the column header cannot label a control on its own.
- Fixed `width` on narrow columns (quantity, price, checkbox, actions) so the table does not jump as values change.
- Right-aligned numeric inputs (`text-end`) matching their column headers.
- `aria-label` and `title` on the icon-only Remove button; keep the row's own name out of it unless it helps ("Remove row" is enough in a table).
- Validation: add `is-invalid` and `aria-invalid="true"` to the control and a `<div class="invalid-feedback text-start">` below it, with a small warning icon in front of the message.
- A visible save state (the preview shows it in the caption with a success or warning icon) and your own save and cancel actions.

## Appearance

Each control keeps the full input treatment (`surface-raised`, `border-strong` edge, `radius-sm`, solid focus ring) so every cell is recognizably editable. Column headings sit on `surface-sunken` with `1rem` above and `.875rem` below, and the first row starts `.875rem` under them, so the headings never crowd the inputs. The Add row button is a full-width dashed-edge button in `primary-emphasis` that fills with `primary-subtle` on hover. Computed cells are plain text. The footer is `surface-sunken`.

## Do

- Use this for up to about 10 rows and 7 columns; beyond that, edit one row at a time in a form.
- Focus the first control of a newly added row.
- Confirm or offer undo for Remove when a row holds more than a name.

## Don't

- Don't move Add row outside the table; it belongs in the last row.
- Don't hide the borders on controls to make the table look lighter; it removes the edit affordance.
- Don't validate only on submit; show errors in the cell as soon as the user types or leaves it.
