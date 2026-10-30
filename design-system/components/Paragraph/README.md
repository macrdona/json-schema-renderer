Running text in four sizes: lead, body, small and caption, set in DM Sans at 16px with a 1.55 line height.

## Markup

```html
<p class="lead text-measure">Manage how your team is billed and who can change it.</p>
<p class="text-measure">Changes apply from the <strong>next billing cycle</strong>. <a href="#">Check the math</a>.</p>
<p class="small text-body-secondary">We only use your billing email to send receipts.</p>
```

| Style | Size / line height | Class | Use |
| --- | --- | --- | --- |
| lead | 20 / 1.5 | `.lead` | One opening paragraph under a page title |
| body | 16 / 1.55 | none | Default paragraph |
| body-sm | 14 / 1.5 | `.small` | Help text, dense tables, notes |
| caption | 13 / 1.4 | `.small` at `.8125rem` | Timestamps and footnotes |

## You provide

- Copy in sentence case, in short paragraphs of two to four sentences.
- A measure cap of `text-measure` (65ch) on any paragraph wider than 700px.

## Appearance

Body text is `ink`. Secondary text uses `.text-body-secondary` (`ink-muted`), which holds 4.5:1 on `surface`, `surface-raised` and `surface-sunken`. Links are `primary`, underlined, and darken to `primary-hover`. `<strong>` is bold 700 (no color change), `<em>` is italic, and `<code>` is DM Mono on `surface-sunken`.

## Do

- Write links as the destination or action ("Check the math"), not "click here".
- Use bold sparingly, for a phrase the reader must not miss.

## Don't

- Don't use `ink-muted` for essential instructions.
- Don't justify or center body paragraphs.
