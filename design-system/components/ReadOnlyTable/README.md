A table for showing data the reader cannot change: a header row, row headers, columns of text, status and numbers, an optional footer total, and a compact striped variant.

## Markup

```html
<div class="table-card">
  <div class="table-responsive">
    <table class="table table-hover align-middle">
      <caption>Invoices issued in October. Amounts include tax.</caption>
      <thead>
        <tr>
          <th scope="col">Invoice</th>
          <th scope="col">Customer</th>
          <th scope="col" class="text-end">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr><th scope="row">INV-2041</th><td>Harbor Street Cafe</td><td class="text-end">$1,240.00</td></tr>
      </tbody>
      <tfoot>
        <tr><th scope="row" colspan="2">Total outstanding</th><td class="text-end">$4,413.50</td></tr>
      </tfoot>
    </table>
  </div>
</div>
```

Variants: `table-hover` (row highlights in `primary-subtle`), `table-striped` (alternate rows in `surface-sunken`), `table-sm` (compact padding). `table-card` is the rounded, bordered wrapper; omit it when the table sits inside a card already.

## You provide

- `<th scope="col">` in the header and `<th scope="row">` for the first cell of each row when it identifies the row.
- `class="text-end"` on every numeric column, in both the header and the cells.
- A `<caption>` that says what the table shows, and units or currency where they apply.
- Status as a badge with a word in it (`Paid`, `Overdue`), never a color dot alone.

## Appearance

Table body `surface-raised`, header and footer `surface-sunken` with 600-weight 14px text, rules in `border` with a stronger line under the header. Cells have `.75rem 1rem` padding (`.375rem .625rem` in `table-sm`). Numbers use tabular figures so decimals line up. Corners use `radius-lg` on `table-card`.

## Do

- Left-align text, right-align numbers, and keep the header aligned with its column.
- Order rows by something meaningful and say so in the caption when it is not obvious.
- Wrap wide tables in `table-responsive` so they scroll instead of squeezing.

## Don't

- Don't use a table for layout.
- Don't pack more than about 7 columns; split or let the reader choose columns.
- Don't rely on stripes or hover alone to carry meaning.
