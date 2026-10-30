Plain bulleted (`<ul>`) and numbered (`<ol>`) lists with teal markers, styled automatically when the list has no class.

## Markup

```html
<ul>
  <li>Invoices are issued on the first of each month.</li>
  <li>Payment methods
    <ul>
      <li>Credit or debit card</li>
    </ul>
  </li>
</ul>

<ol>
  <li>Open <strong>Billing</strong> from the account menu.</li>
  <li>Choose <strong>Change plan</strong>.</li>
</ol>
```

Lists with a class (`list-unstyled`, `list-group`, `nav`) keep Bootstrap's own styling, so only classless `ul` and `ol` pick up this treatment.

## You provide

- Items of parallel structure: all full sentences or all fragments, not a mix.
- `<ol>` only when order matters; `<ul>` otherwise.

## Appearance

Indent `1.5rem`, `.375rem` between items, markers in `primary` (numbers are bold with tabular figures), second-level bullets switch to open circles. Item text is `ink`.

## Do

- Keep to 3 to 7 items and 1 level of nesting (2 at most).
- End every item with a period if any item is a full sentence.

## Don't

- Don't use a list for two items; write a sentence.
- Don't use bullets as a layout tool for labels and values; use a table.
