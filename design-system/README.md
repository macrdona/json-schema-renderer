Tidewater is a calm teal-and-warm-neutral theme for Bootstrap 5.3. It keeps Bootstrap's markup and class names and replaces its colors, type and radii through CSS variables, so any Bootstrap 5.3 page adopts it by loading two extra stylesheets.

## Using it with Bootstrap 5.3

- Load in this order: Bootstrap 5.3 CSS, then `tokens.css`, then `theme/bootstrap-theme.css`. In this artifact `components/bundle.css` already contains Bootstrap 5.3.8 followed by the theme layer.
- Set the same value on `<html>` twice: `data-theme="light"` (or `dark`) and `data-bs-theme="light"` (or `dark`). Tokens follow `data-theme`; Bootstrap's own dark styles follow `data-bs-theme`.
- Keep Bootstrap's classes. Write `btn btn-primary`, `form-control`, `form-check`, `table`, not new class names. The theme adds only a few helpers: `eyebrow`, `text-measure`, `table-card`, `table-edit`, `table-add` with `btn-add-row`, `btn-icon`, `icon` (with `icon-sm` and `icon-lg`), `status-msg` and `banner`.
- Never write a literal hex value in markup. Use a Bootstrap class or a token (`var(--primary)`). The one exception is Bootstrap's `--bs-*-rgb` triples that power `.text-primary` and `.bg-success`; they are generated into `theme/bootstrap-theme.css` from `tokens.json`, so change a color in the tokens and regenerate that file.
- Bootstrap's JavaScript (`bootstrap.bundle.js`) is needed only for interactive dropdown menus, modals and the like. The theme styles it; it does not replace it.

## Content fundamentals

- Write in sentence case everywhere: labels, buttons, headings, table headers. "Email address", "Save changes", "Invoice history".
- Label fields with the thing ("Phone number"). Start buttons with a verb ("Add row", "Remove", "Change plan").
- Help text is one short sentence ending in a period ("As it appears on your ID."). Error text says what to do next ("Enter a 10-digit phone number."), never what went wrong ("Invalid input").
- Speak to the reader as "you". Use "we" only when a person or team is acting ("We'll email a receipt").
- No emoji, no exclamation marks, no jargon the reader did not bring.

## Visual foundations

**Color.** Three grounds: `surface` (page), `surface-raised` (inputs, cards, table bodies, menus) and `surface-sunken` (table headers, stripes, disabled and read-only fields). Text is `ink`; `ink-muted` is for help text, placeholders and captions only, never for an instruction the reader must follow. There is one brand accent, `primary` teal: fills pair with `on-primary` text, and as text or a link it reads directly on any ground. Status colors (`success`, `danger`, `warning`, `info`) always appear with a word or an icon, never as a color alone. Tinted backgrounds use `*-subtle` with `*-emphasis` text. Use `border` for decorative hairlines and `border-strong` for the edge of anything interactive.

**Type.** DM Sans for everything, DM Mono for code and identifiers only. One `heading-1` per page; do not skip levels; headings carry slightly negative tracking. Set paragraphs in `body` (16px / 1.55) and cap line length at 65ch with `text-measure`. Numbers in tables use tabular figures and are right-aligned.

**Spacing.** Use `space-1` to `space-5` (4, 8, 16, 24, 48px), which are Bootstrap spacers 1 to 5: `mb-3` between fields, `mb-4` between form sections, `mb-5` between page sections.

**Radius and shadow.** `radius-md` (8px) on inputs, selects and buttons; `radius-sm` (4px) on checkboxes, badges and menu items; `radius-lg` (12px) on table cards, menus and panels. Shadows belong to floating layers only: `shadow-md` on dropdown menus, `shadow-lg` on modals. Inputs and resting tables have none.

**Focus.** Every interactive element shows a solid 2px `focus-ring` outline with a 2px offset. Never remove it. The ring holds 3:1 or better on all three grounds in both themes.

**States.** Hover darkens a fill to its `*-hover` token and strengthens a control's edge to `ink`. Disabled controls use `surface-sunken` with `ink-muted` text. Invalid means a `danger` edge, an icon and a message beneath the control; valid is the same with `success`.

**Dark theme.** A control's fill color lightens in the dark theme, so text on it flips to a dark `on-*` token. Always use the `on-*` token, never white.

## Components

Form: `TextInput`, `Checkbox`, `RadioGroup`, `CheckboxGroup`, `Dropdown` (select field and action menu). Typography: `Headings` (h1 to h6 and the page header), `Paragraph`, `BulletList`. Tables: `ReadOnlyTable`, `EditableTable` (Add row and Remove live inside the table). Feedback: `StatusIcon` (info, warning, success and error icons with inline messages) and `Banner` (dismissible message bar). Buttons are restyled because the form and table components use them, but they have no guideline page of their own: use `btn-primary` for the single main action, `btn-outline-*` for secondary actions and `btn-sm` inside tables.

## Iconography

No icon font or sprite is bundled. Icons are small inline SVGs on a 20 x 20 grid with a 1.75 stroke, round caps and joins, drawn in `currentColor` so they take the color of the text beside them. The set is info, warning, success, error, plus (Add row) and trash (Remove); their markup is in the `StatusIcon` and `EditableTable` guidelines. Bootstrap's own form glyphs (select caret, check mark, indeterminate dash, radio dot) are redrawn in token colors for each theme. Every status icon sits next to a word and is `aria-hidden`; icon-only buttons carry an `aria-label`. Prefer a text label over an icon, and add no decorative icons to headings, labels or buttons. For anything beyond this set, use Bootstrap Icons as inline SVG in `currentColor`; that is a recommendation, not yet part of this system.
