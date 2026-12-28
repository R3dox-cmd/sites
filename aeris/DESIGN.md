# AERIS — Design System

AERIS is a fictional aerial-imaging brand. The storefront borrows the typographic
discipline and surfaces of Apple's marketing system and the option-first purchase
mechanics of DJI's commerce pages, then applies both to a small, coherent product
range. This document is the contract between the archived specifications in
[`design-refs/`](design-refs) and the implementation in
[`public/assets/css/tokens.css`](public/assets/css/tokens.css).

Sources:

- [`design-refs/apple.com.DESIGN.md`](design-refs/apple.com.DESIGN.md) — canonical
  colour, type, spacing, radius, and breakpoint system.
- [`design-refs/dji.com.DESIGN.md`](design-refs/dji.com.DESIGN.md) — product
  configuration cards, sticky purchase patterns, comparison table, and
  operational-dashboard conventions.

---

## 1. Principles

1. **The product is the hero.** Photography is monochrome, full-bleed, and
   quiet. Chrome recedes; the aircraft does not.
2. **One action colour.** Blue is reserved for links and primary actions. It is
   never decorative.
3. **Precision over decoration.** Hairlines, 8-point spacing, disciplined
   tracking, and exactly three radii carry the interface.
4. **Two moods, one system.** White/parchment for browsing and configuration;
   near-black tiles for cinematic features. Type and spacing do not change
   between them.
5. **Commerce is configuration.** Colour and capability are chosen before a
   price is shown; the cart is a slide-over, not a page transition.

---

## 2. Colour

All colours are defined once as custom properties. Components never use raw
hex values.

| Token | Value | Role |
| --- | --- | --- |
| `--color-primary` | `#0066cc` | Links, primary buttons, focus affordances |
| `--color-primary-focus` | `#0071e3` | Hover/active primary, visible focus |
| `--color-primary-on-dark` | `#2997ff` | Links on near-black surfaces |
| `--color-ink` | `#1d1d1f` | Headlines and primary copy |
| `--color-body` | `#1d1d1f` | Default body copy |
| `--color-body-on-dark` | `#ffffff` | Copy on dark tiles |
| `--color-body-muted` | `#cccccc` | Secondary copy on dark tiles |
| `--color-ink-muted-80` | `#333333` | Strong secondary copy |
| `--color-ink-muted-48` | `#7a7a7a` | Metadata, captions, placeholders |
| `--color-hairline` | `#e0e0e0` | Borders, dividers, control outlines |
| `--color-divider-soft` | `#f0f0f0` | Inside-card row dividers |
| `--color-canvas` | `#ffffff` | Primary page and card surface |
| `--color-canvas-parchment` | `#f5f5f7` | Alternate sections, page wash |
| `--color-surface-pearl` | `#fafafc` | Table headers, inset controls |
| `--color-surface-tile-1` | `#272729` | Cinematic feature surface |
| `--color-surface-tile-2` | `#2a2a2c` | Nested dark surfaces |
| `--color-surface-tile-3` | `#252527` | Deepest dark surface |
| `--color-surface-black` | `#000000` | Full-bleed hero ground |
| `--glass-bg` | `rgba(245, 245, 247, 0.8)` | Sticky nav and utility panels |
| `--overlay` | `rgba(0, 0, 0, 0.42)` | Scrims behind drawers and dialogs |

**Rules**

- Blue text on white and white text on `#0066cc` both exceed 4.5:1. Muted text
  (`#7a7a7a`) is for 14 px-and-larger metadata only.
- Dark tiles use pure white for headlines and `#cccccc` for supporting copy.
- Colour is never the only status signal: the order dashboard pairs dots with
  labels, and confirmation states pair colour with iconography and text.

---

## 3. Typography

Inter is self-hosted as a single variable font (weights 300–700) in
`public/assets/fonts/`. No external font requests are made. The full scale is
declared in `tokens.css` and consumed through `.t-*` classes.

| Class | Size | Weight | Line height | Tracking | Use |
| --- | --- | --- | --- | --- | --- |
| `.t-hero` | 56 px | 600 | 1.07 | −0.28 px | Homepage hero (desktop) |
| `.t-display-lg` | 40 px | 600 | 1.1 | 0 | Section and page titles |
| `.t-display-md` | 34 px | 600 | 1.47 | −0.374 px | Dialog and success titles |
| `.t-lead` | 28 px | 400 | 1.14 | +0.196 px | Hero/product lead |
| `.t-lead-airy` | 24 px | 300 | 1.5 | 0 | Editorial standfirsts |
| `.t-tagline` | 21 px | 600 | 1.19 | +0.231 px | Product names, feature titles |
| `.t-body-strong` | 17 px | 600 | 1.24 | −0.374 px | Emphasised body |
| `.t-body` | 17 px | 400 | 1.47 | −0.374 px | Default body |
| `.t-caption` | 14 px | 400 | 1.43 | −0.224 px | Supporting copy |
| `.t-caption-strong` | 14 px | 600 | 1.29 | −0.224 px | Labels, tabular metadata |
| `.t-fine` | 12 px | 400 | 1 | −0.12 px | Legal, helper text |
| `.t-nav` | 12 px | 400 | 1 | −0.12 px | Global navigation |

Headlines are set in the display stack; interface copy and tabular data use the
text stack. Both resolve to Inter, which keeps the transition seamless while
allowing the stacks to diverge in future.

**Responsive type**

- Below 1068 px the hero steps to 40 px.
- Below 640 px the hero steps to 34 px / 1.1, and the hero lead becomes 21 px.
- Long headings use `text-wrap: balance` where the layout allows it.
- Numerals in the dashboard use tabular alignment for scanning.

---

## 4. Spacing, layout, and shape

The spacing scale is 4 / 8 / 12 / 17 / 24 / 32 / 48 / 80 px. Component padding
prefers 17 px and 24 px; section rhythm is 80 px on desktop and 48 px below
735 px. The 17 px step is deliberate: it is the Apple body-leading unit used by
the source specification and keeps dense UI from feeling like a generic 8-point
framework.

- Content width: `1440px` maximum (`--content-max`).
- Reading measure: `980px` maximum (`--text-max`).
- Gutters: 24 px desktop, 17 px mobile.
- Shared container: `.container` (980 px) and `.container-wide` (1440 px).
- Grid: 12-column mental model; product cards resolve to 3 / 2 / 1 columns at
  1068 / 833 / 640 px.
- Header: 44 px Apple global-nav rhythm plus a 52 px utility band. The storefront
  uses a 60 px-ish sticky glass nav in practice, with `backdrop-filter` and a
  hairline that only appears on scroll.

**Radii**

`5 px` (chips/inputs), `8 px` (small cards), `11 px` (medium surfaces),
`18 px` (cards and panels), `9999 px` (pills and dots). Buttons are pills; cards
are 18 px; dialogs are 18 px.

**Elevation**

Soft, low-contrast shadows only. The canonical product shadow is
`rgba(0, 0, 0, 0.22) 3px 5px 30px`. Panels use a 24–64 px ambient shadow at low
opacity. Glass surfaces combine `saturate(180%) blur(20px)` with an 80 % opaque
parchment fill so text stays legible over photography.

---

## 5. Components

### Navigation

- Sticky, translucent parchment bar with a single bottom hairline.
- 12 px nav labels, 44 px minimum target height, generous horizontal gaps.
- Search opens an absolute overlay beneath the bar; the mobile menu does the
  same, with a maximum height tied to `100svh`.
- The bag control carries a live count badge; the announcement bar above the nav
  is the only persistent promotional surface.

### Hero

- Full-bleed monochrome photograph on a black ground, with a left-to-right scrim
  for copy contrast.
- Eyebrow with a blue status dot, 56 px headline, 24 px lead, primary/secondary
  button pair, then a hairline-separated meta row for rating and key specs.
- A subtle “Scroll to explore” affordance anchors the bottom edge on desktop.

### Product cards

- 18 px radius, hairline border, white surface, 17 px internal padding.
- Square media button opens the quick view; a hover-revealed search glyph
  signals inspectability.
- Product name, tagline, price, and rating form a fixed order. Colour swatches
  and capability chips sit below, followed by a full-width primary button.
- Selected chips are near-black pills; unselected chips are hairline outlines.
- Prices always reflect the selected variant and are recomputed from the shared
  catalogue.

### Cart drawer

- 430 px slide-over from the right, full-width below 640 px.
- Header with item count; scrollable line items; footer pinned to the bottom.
- Each line: 72 px thumbnail, name, colour + variant, quantity stepper, remove.
- A free-express progress meter sits above the subtotal.
- Closed drawers use `visibility: hidden` after the transform transition so
  off-screen controls cannot receive focus.

### Checkout dialog

- Native `<dialog>` with a two-column grid: form at left, sticky summary at
  right; collapses to a single column below 833 px.
- Field validation is inline and server-confirmed. Every input has a persistent
  label, an error slot wired with `aria-describedby`, and a visible focus ring.
- Delivery options are radio cards showing resolved shipping cost.
- Success state replaces the form with the order number and a plain-language
  summary; the cart is cleared and the dialog is scroll-reset.

### Order dashboard (`/admin`)

- Same tokens on parchment; a compact operations nav with a live SSE pill.
- Five stat cards (orders, pending, confirmed, shipped, order value), then a
  bordered table card with search, status filter tabs, and counts.
- Table columns: order, placed, customer, itemized breakdown, total, status,
  details. Rows show every line with quantity and variant.
- Status is a three-way segmented control; changes persist immediately and
  broadcast over SSE.
- The detail drawer repeats the status control, customer, address, fulfilment
  metadata, itemized totals, notes, and an event timeline.
- Focus is trapped in the drawer; Escape and scrim clicks close it and return
  focus to the invoking control.

### Sign-in

- Centered 460 px card on a subtle radial parchment wash.
- One password field with a show/hide control, inline error region, and a demo
  hint only when the server is running with the default password.
- The form reports rate limiting and network failure distinctly.

---

## 6. Motion

- Standard easing: `cubic-bezier(0.22, 0.61, 0.36, 1)`.
- Drawers and dialogs: 280 ms transform; scrims: 200 ms opacity.
- Hover/focus transitions: 120–160 ms.
- The live-order dot pulses on a 2.6 s loop; new table rows highlight for 2.4 s.
- `prefers-reduced-motion: reduce` collapses all animations and transitions to
  0.01 ms and disables smooth scrolling. No information is conveyed by motion
  alone.

---

## 7. Accessibility

- Semantic landmarks (`header`, `nav`, `main`, `section`, `footer`), skip link,
  and one `h1` per page.
- All interactive controls are native buttons, links, inputs, or labels.
- Visible focus via `outline: 2px solid var(--color-primary-focus)` with offset.
- Dialogs use native `<dialog>` plus focus trapping; drawers set
  `aria-hidden` and manage focus return.
- The dashboard table uses `<caption>`, `<th scope="col">`, and live-region
  toasts. Status controls expose `aria-pressed`.
- Images are monochrome but never the sole carrier of meaning; alt text
  describes the product and setting.
- Colour contrast targets WCAG 2.1 AA for text and UI boundaries.
- Forms validate on the client for speed and on the server for truth; errors
  are announced and focusable.

---

## 8. Responsive behaviour

| Breakpoint | Change |
| --- | --- |
| ≤ 1068 px | Hero type steps down; dark feature becomes stacked; reviews 2-up |
| ≤ 833 px | Desktop nav links hide behind the menu button; product grid 2-up; checkout stacks; quick view stacks |
| ≤ 640 px | Product grid 1-up; hero 34 px; buttons full-width; cart drawer full-width; table toolbar stacks |
| ≤ 419 px | Icon-only nav actions; filter pills drop counts to stay on one line |

The dashboard additionally collapses stats to 3-up and then 2-up, and turns the
detail drawer into a full-screen sheet below 640 px. Tables scroll horizontally
inside their card rather than forcing page overflow.

---

## 9. Content and imagery

- Voice: confident, concrete, lightly technical. No exclamation marks, no
  growth-hack language, no invented certifications.
- Product names are short and physical: One, Air, Frame, Grip, Mic, Volt.
- Photography is licensed stock converted to high-contrast monochrome JPEGs at
  600/1200 px and 960/1600/2400 px widths. No external image URLs are loaded at
  runtime.
- Copy that describes the demo (no payment, illustrative orders) is explicit in
  the FAQ and checkout success state.

---

## 10. Implementation map

| Concern | File |
| --- | --- |
| Tokens, reset, type classes, utilities | `public/assets/css/tokens.css` |
| Storefront layout and components | `public/assets/css/store.css` |
| Dashboard and sign-in | `public/assets/css/admin.css` |
| Storefront markup | `public/index.html` |
| Dashboard markup | `public/admin.html` |
| Sign-in markup | `public/admin-login.html` |
| Catalogue, pricing, variants | `public/assets/js/catalog.js` |
| Storefront behaviour | `public/assets/js/app.js` |
| Dashboard behaviour | `public/assets/js/admin.js` |
| Server, API, auth, SSE | `server/` |
| Integration tests | `tests/aeris.test.js` |

Any new component must consume existing tokens. A new raw colour or arbitrary
pixel value is a design-system change and belongs in `tokens.css` first.
