A message bar that tells the reader something (info, warning, success or error), with an icon, a short title, one or two sentences, an optional action link and, when appropriate, a dismiss button. Built on Bootstrap's `.alert`.

## Markup

```html
<div class="alert alert-warning alert-dismissible" role="alert">
  <svg class="icon alert-icon" viewBox="0 0 20 20" aria-hidden="true">...</svg>
  <div class="alert-body">
    <div class="alert-heading">Your card expires next month</div>
    <p>The card ending in 4242 expires Nov 30. <a href="#" class="alert-link">Update payment method</a></p>
  </div>
  <button type="button" class="btn-close" aria-label="Dismiss"></button>
</div>
```

Pick the variant with `alert-info`, `alert-warning`, `alert-success` or `alert-danger`, and the matching icon from `StatusIcon`. For a banner that spans the top of a page or panel, add `banner` (square corners, bottom hairline, `1.5rem` side padding) and place it before the page content.

Dismissing needs script. On a site that loads Bootstrap's JavaScript, add `data-bs-dismiss="alert"` to the close button. The preview uses a few lines of its own script and an `aria-live` region that announces "Banner dismissed".

## You provide

- `role="status"` for info and success, `role="alert"` for warning and error, so screen readers announce them at the right urgency.
- The icon for the kind, as `aria-hidden` inline SVG, and a title that says what happened in under six words.
- A message of one or two sentences, with at most one action as `alert-link`.
- The decision to remember a dismissal (for example, store it per user) so the banner does not return on every page load.
- `aria-label="Dismiss"` on the close button.

## Appearance

Fill `*-subtle`, border `*-subtle-border`, title and text in `*-emphasis`; the icon takes the same color. All pairs hold 4.5:1 in both themes. The close button is a 32px target with a solid 2px `focus-ring` outline. Corners use `radius-lg` (none on `banner`).

## Do

- Show one banner at a time per page area; stack at most three.
- Make info, success and non-blocking warning banners dismissible.
- Put the action in the sentence as a link rather than adding a button.

## Don't

- Don't make an error dismissible while it still blocks the task; leave off the close button and let it clear when the problem is fixed.
- Don't use a banner for field validation; use the inline message under the field.
- Don't auto-dismiss on a timer.
