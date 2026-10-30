Four status icons (info, warning, success, error) drawn as inline SVG in `currentColor`, plus the inline message pattern that pairs an icon with a short sentence.

## Markup

```html
<svg class="icon" viewBox="0 0 20 20" aria-hidden="true">
  <circle cx="10" cy="10" r="8"/>
  <path d="M10 9v5"/>
  <circle cx="10" cy="6.25" r=".9" fill="currentColor" stroke="none"/>
</svg>
```

The other three, all on the same 20 x 20 grid with a 1.75 stroke:

| Icon | Inner markup |
| --- | --- |
| warning | `<path d="M10 2.75 18 16.5H2Z"/><path d="M10 7.75v3.75"/><circle cx="10" cy="14" r=".9" fill="currentColor" stroke="none"/>` |
| success | `<circle cx="10" cy="10" r="8"/><path d="m6.5 10.25 2.5 2.5 4.5-5"/>` |
| error | `<circle cx="10" cy="10" r="8"/><path d="m7.25 7.25 5.5 5.5m0-5.5-5.5 5.5"/>` |

Inline message under a field or in a table cell:

```html
<div class="status-msg text-warning">
  <svg class="icon" viewBox="0 0 20 20" aria-hidden="true">...</svg>
  <span>Caps Lock is on.</span>
</div>
```

## Color pairing

| Kind | Class | Token behind it |
| --- | --- | --- |
| Info | `text-info` | `info` |
| Warning | `text-warning` | `warning-emphasis` (the amber `warning` fill is too light to read as a line or text) |
| Success | `text-success` | `success` |
| Error | `text-danger` | `danger` |

All four hold 4.5:1 or better on `surface`, `surface-raised` and `surface-sunken` in both themes, which also covers the 3:1 an icon needs.

## You provide

- A text message next to every icon. The icon is decoration (`aria-hidden="true"`); the words carry the meaning, so color is never the only signal.
- One of the four color classes on the wrapper, so the icon and its sentence share a color.
- Size: `icon` follows the text (1.25em), `icon-sm` is 16px, `icon-lg` is 24px.

## Do

- Pair info with neutral facts, warning with things that need action soon, success with completed actions, error with failures.
- Put the icon before the message and keep the message to one sentence.

## Don't

- Don't use an icon on its own, or as the only difference between two rows.
- Don't use the warning icon for errors that already happened; use error.
- Don't add decorative icons to buttons, headings or labels.
