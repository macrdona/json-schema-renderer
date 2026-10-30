Heading levels `h1` to `h6` in DM Sans, plus the page header pattern (eyebrow, `h1`, lead, actions) that opens a page.

## Markup

```html
<header class="mb-5 pb-4 border-bottom">
  <div class="eyebrow">Billing</div>
  <h1>Plans and invoices</h1>
  <p class="lead text-measure">See what you pay for and download past invoices.</p>
</header>
<h2>Billing and plans</h2>
```

Use the element for the document outline and a size class (`h3`, `h4`...) only when the visual size must differ from the level.

## Scale

| Level | Size / line height | Weight | Tracking | Use |
| --- | --- | --- | --- | --- |
| h1 | 40 / 1.15 | 700 | -0.02em | Page title, once per page |
| h2 | 32 / 1.2 | 700 | -0.015em | Major section |
| h3 | 26 / 1.25 | 600 | -0.01em | Subsection |
| h4 | 22 / 1.3 | 600 | -0.005em | Panel or card title |
| h5 | 18 / 1.35 | 600 | 0 | Group inside a panel |
| h6 | 16 / 1.4 | 600 | 0 | Smallest heading |

On screens narrower than 576px, `h1` drops to 32px, `h2` to 26px and `h3` to 22px.

## You provide

- Real heading text in sentence case, ideally under 8 words.
- A logical outline: one `h1`, no skipped levels.

## Appearance

Color `ink`; `eyebrow` text is `primary-emphasis`, 13px uppercase with 0.08em tracking. Headings balance their line breaks. Space below a heading is `.5rem` by default; give section headings `mt-5`.

## Do

- Put the lead paragraph directly under the `h1`, capped with `text-measure`.
- Use the eyebrow for the section or product area, never for decoration.

## Don't

- Don't pick a heading level for its size.
- Don't center long headings or set them in all caps.
