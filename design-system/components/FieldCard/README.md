A read-only card that shows labeled fields and their values, laid out as a grid of columns or as a list of rows, with an optional header action and titled sections. Built on Bootstrap's `.card` and a semantic description list (`<dl>`).

## Markup: columns

```html
<div class="card field-card">
  <div class="card-header">
    <h2 class="h5">Account details</h2>
    <a class="btn btn-outline-secondary btn-sm" href="#">Edit</a>
  </div>
  <div class="card-body">
    <dl class="field-grid field-cols-3">
      <div><dt>Account ID</dt><dd><span class="font-monospace">ACC-20418</span></dd></div>
      <div><dt>Owner</dt><dd>Priya Raman</dd></div>
      <div><dt>Phone</dt><dd><span class="text-body-secondary">Not provided</span></dd></div>
      <div class="field-span-all"><dt>Billing address</dt><dd>Harbor Street Cafe<br>214 Water Street</dd></div>
    </dl>
  </div>
</div>
```

`field-grid` is a two-column grid by default; add `field-cols-1`, `field-cols-3` or `field-cols-4` to change it. Fields flow left to right, then down. `field-span-2` makes a field two columns wide and `field-span-all` makes it full width, which suits addresses, notes and other long values. Below 768px three and four columns drop to two, and below 576px everything drops to one.

## Markup: rows

```html
<dl class="field-rows">
  <div><dt>Customer</dt><dd>Lumen Dental</dd></div>
  <div><dt>Due</dt><dd>Oct 21, 2026</dd></div>
</dl>
```

`field-rows` puts the label on the left (up to 12rem) and the value on the right, with a hairline between rows. Below 576px the label stacks above the value. Use it for a short list where the reader scans labels down the left edge.

## Sections

Wrap each group in `<section class="field-section">` with an `<h3 class="field-section-title">` and its own `field-grid`. Sections are separated by a hairline and `1.5rem` of space.

## You provide

- Every field as a `<div>` holding one `<dt>` (the label) and one `<dd>` (the value) inside the `<dl>`.
- A card title as a heading (`h2` or `h3` with class `h5`), at the level that fits the page outline.
- A visible fallback for a missing value: `<span class="text-body-secondary">Not provided</span>`. Never leave a value blank or show a bare dash.
- Formatted values: dates, currency and numbers already formatted for the reader, identifiers in `font-monospace`, emails and URLs as links.
- Status values as a word with an icon (`status-msg`, see `StatusIcon`) or a subtle badge, never a color alone.
- An optional header action such as `Edit`, as a `btn-outline-secondary btn-sm` link or button. The card itself has no editing behavior.

## Appearance

Card body on `surface-raised` with a `border` edge and `radius-lg` corners; header on `surface-sunken` with the title at 18px 600. Labels are 14px 500 in `ink-muted` (4.5:1 or better on every ground in both themes); values are 16px in `ink`. Grid gaps are `1.25rem` between rows and `1.5rem` between columns. Long values wrap and break rather than overflow the card.

## Do

- Put the most important fields first; the reading order is the DOM order.
- Keep labels to one to three words, in sentence case, with no trailing colon.
- Use 2 columns for most cards, 3 for wide pages, and 1 when the card sits in a narrow column or side panel.
- Use `field-rows` when every label is a different length and a single column reads best.

## Don't

- Don't use this card for data the reader can edit; use a form with `TextInput`.
- Don't use it for records that compare across many items; use `ReadOnlyTable`.
- Don't put buttons or inputs inside values, apart from links.
- Don't use a table or `<br>`-separated `<p>` text for label and value pairs; the `<dl>` is what lets screen readers announce each pair.