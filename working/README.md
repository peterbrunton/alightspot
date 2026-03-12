# Spotlight Theme — Horizon 3.4.0 Migration

## Overview

This `working/` directory is the deployment-ready Shopify theme built by migrating Spotlight's customisations from **Horizon 2.1.4** (`live/`) into **Horizon 3.4.0** (`clean/`).

### Rules

- `clean/` — untouched Horizon 3.4.0 reference. Never edited.
- `working/` — deployment-ready. Started as a copy of `clean/`, with Spotlight customisations layered on top.
- All custom or edited Liquid/JS/CSS files use a `spotl-` prefix (e.g. `spotl-header.liquid`).
- Internal shared block files (rendered only from within a parent section) use `_spotl-` prefix.
- Base theme files in `working/` must not be edited — with the narrow exceptions listed below.

---

## Modified Base Files

These are Horizon 3.4.0 base files that required modification. Each has a documented reason why a `spotl-` prefixed alternative was not possible.

### `layout/theme.liquid`

Adds Spotlight-specific snippet renders that must live in the root layout:

- `{% render 'spotl-body-classes' %}` — body class utilities
- `{% render 'spotl-gtm-body' %}` — Google Tag Manager body script
- `{% render 'spotl-pandectes-head' %}` — Pandectes cookie consent head script
- `{% render 'spotl-stylesheets' %}` — Spotlight CSS includes
- `{% render 'spotl-scripts' %}` — Spotlight JS includes
- `{% render 'spotl-cart-reservation-timer' %}` — cart timer component

### `config/settings_schema.json`

Adds Spotlight custom theme settings:

- Roundel configuration (product card badge imagery)
- Cart extras settings (upsell, GWP, reservation timer)

### `locales/en.default.json`

Adds Spotlight locale strings for:

- Cart reservation timer UI
- Upsell block copy
- Personalisation block copy
- GWP messaging

### `sections/section-rendering-product-card.liquid`

Kept identical to clean 3.4.0. A `spotl-` prefix is impossible here because `variant-picker.js` (line 282) and `product-card.js` (line 588) both hardcode `section_id=section-rendering-product-card` in their fetch calls. Any rename would break swatch-driven card re-renders.

### `sections/header-group.json`

References `spotl-header` and `spotl-header-announcements` section types instead of the base `header` and `header-announcements`.

### `sections/footer-group.json`

Rebuilt from `live/sections/footer-group.json` with all section/block types updated to `spotl-` prefixed equivalents. Contains Spotlight's actual footer content (menus, social links, PETA logo, payment icons, etc.).

Type replacements applied:

| Original type | Working type |
|---|---|
| `footer` | `spotl-footer` |
| `footer-utilities` | `spotl-footer-utilities` |
| `_footer-copyright` | `_spotl-footer-copyright` |
| `_footer-policy-list` | `_spotl-footer-policy-list` |
| `payment-installments` | `spotl-payment-installments` |

### `templates/*.json`

Five templates updated to reference `spotl-` section types:

| Template | Changed type |
|---|---|
| `templates/collection.json` | `main-collection` → `spotl-main-collection` |
| `templates/product.json` | `product-information` → `spotl-product-information` |
| `templates/404.json` | `product-list` → `spotl-product-list` |
| `templates/cart.json` | `product-list` → `spotl-product-list` |
| `templates/index.json` | `product-list` → `spotl-product-list` |

---

## Custom Files (spotl- prefix)

### Sections

| File | Description |
|---|---|
| `spotl-footer.liquid` | Spotlight footer with `layout-panel-flex` column structure |
| `spotl-header-announcements.liquid` | Announcement bar section with countdown support |
| `spotl-header.liquid` | Spotlight header with mega menu and custom actions |
| `spotl-hero-banner.liquid` | Unique to Spotlight — desktop/mobile media hero with overlay content |
| `spotl-inject-gwp.liquid` | Gift-with-purchase injection system using `GWPManager` JS class |
| `spotl-main-collection.liquid` | Horizon 3.4.0 base + `search_visibility.hidden` metafield filter + infinite scroll |
| `spotl-preview-product-list.liquid` | Unique to Spotlight — preview product listing layout |
| `spotl-product-information.liquid` | Product page section with Spotlight block configuration |
| `spotl-product-list.liquid` | Horizon 3.4.0 base + `search_visibility.hidden` metafield filter |
| `spotl-results.liquid` | Unique to Spotlight — results/outcomes page section |
| `spotl-timeline.liquid` | Unique to Spotlight — timeline display section |

### Blocks

Internal blocks (rendered only from within parent sections) use `_spotl-` prefix:

| File | Description |
|---|---|
| `_spotl-announcement-with-countdown.liquid` | Announcement bar block with countdown timer |
| `_spotl-footer-copyright.liquid` | Footer copyright text block |
| `_spotl-footer-policy-list.liquid` | Footer policy links list block |
| `_spotl-header-logo.liquid` | Header logo block |
| `_spotl-header-menu.liquid` | Header navigation menu block |
| `_spotl-header-secondary-menu.liquid` | Header secondary navigation block |
| `_spotl-product-card-gallery.liquid` | Product card media gallery block |
| `_spotl-tab-panel.liquid` | Tab panel content block |

User-facing blocks (selectable in theme editor):

| File | Description |
|---|---|
| `spotl-buy-buttons.liquid` | Buy buttons block with Spotlight customisations |
| `spotl-checkbox-upsell.liquid` | Checkbox-style upsell product block |
| `spotl-countdown-timer.liquid` | Countdown timer display block |
| `spotl-featured-discount-code.liquid` | Discount code reveal block |
| `spotl-footer-utilities.liquid` | Footer utilities block (kept as block to match live structure; Horizon 3.4.0 made this a section) |
| `spotl-line-item-property.liquid` | Line item property input block |
| `spotl-media.liquid` | Media display block with Spotlight overrides |
| `spotl-payment-installments.liquid` | Payment instalments display block |
| `spotl-personalisation.liquid` | Product personalisation input block |
| `spotl-product-variations.liquid` | Product colour variations block using `variation-swatch` snippet |
| `spotl-tabs.liquid` | Tabbed content block |
| `spotl-timeline-step.liquid` | Individual timeline step block |

### Snippets

| File | Description |
|---|---|
| `spotl-add-to-cart-button.liquid` | Add to cart button with Spotlight state logic |
| `spotl-body-classes.liquid` | Outputs body CSS classes for Spotlight features |
| `spotl-cart-products.liquid` | Cart line items with upsell and GWP rows |
| `spotl-cart-reservation-timer.liquid` | Cart reservation countdown timer component |
| `spotl-cart-summary.liquid` | Cart totals and checkout section |
| `spotl-cart-upsell.liquid` | Cart upsell product row |
| `spotl-gtm-body.liquid` | Google Tag Manager noscript body tag |
| `spotl-header-actions.liquid` | Header icon actions (search, account, cart) |
| `spotl-header-drawer.liquid` | Mobile header drawer navigation |
| `spotl-header-row.liquid` | Header row layout wrapper |
| `spotl-location-switch.liquid` | Region/language switcher component |
| `spotl-mega-menu-list.liquid` | Mega menu column list renderer |
| `spotl-pandectes-head.liquid` | Pandectes GDPR consent platform head script |
| `spotl-payment-icons.liquid` | Payment method icon strip |
| `spotl-payment-installments.liquid` | Payment instalments text snippet |
| `spotl-product-card-badges.liquid` | Product card badge overlays (sale, new, etc.) |
| `spotl-product-card-discount-add.liquid` | Product card discount + add-to-cart combined element |
| `spotl-product-card-roundels.liquid` | Product card roundel image overlays |
| `spotl-product-card-variant-url.liquid` | Resolves correct variant URL for product card links |
| `spotl-product-card.liquid` | Product card wrapper — Spotlight customisations on Horizon 3.4.0 base |
| `spotl-scripts.liquid` | Outputs all Spotlight JS `<script>` tags |
| `spotl-stylesheets.liquid` | Outputs all Spotlight CSS `<link>` tags |
| `spotl-variant-main-picker.liquid` | Main variant picker with Spotlight swatch logic |
| `spotl-variation-swatch.liquid` | Colour variation swatch renderer (product card) |
| `variation-swatch.liquid` | Original-name copy required by `spotl-product-variations.liquid` which calls `{% render 'variation-swatch' %}` |

### Assets — JavaScript

| File | Description |
|---|---|
| `spotl-announcement-bar.js` | Announcement bar behaviour + `--announcement-bar-height` CSS variable |
| `spotl-auto-discount-after-add.js` | Automatically applies discount code after cart add |
| `spotl-cart-reservation-timer.js` | Cart timer countdown logic |
| `spotl-countdown-timer.js` | Reusable countdown timer custom element |
| `spotl-klarna.js` | Klarna on-site messaging integration |
| `spotl-klaviyo-signup.js` | Klaviyo email signup form handler |
| `spotl-tabs.js` | Tabs custom element behaviour |

### Assets — CSS

| File | Description |
|---|---|
| `spotl-styles.css` | Global Spotlight style overrides and additions |

### Assets — SVG Swatches

17 swatch SVG files referenced dynamically by `spotl-variation-swatch.liquid` via:

```liquid
'spotl-swatch-' | append: variation_title | handleize | append: '.svg'
```

| File |
|---|
| `spotl-swatch-blush-pink.svg` |
| `spotl-swatch-classic-white.svg` |
| `spotl-swatch-cool-summer.svg` |
| `spotl-swatch-coral-green.svg` |
| `spotl-swatch-electric-blue.svg` |
| `spotl-swatch-emerald-green.svg` |
| `spotl-swatch-graphite-grey.svg` |
| `spotl-swatch-jet-black.svg` |
| `spotl-swatch-midnight-navy.svg` |
| `spotl-swatch-morning-lilac.svg` |
| `spotl-swatch-popular-pink.svg` |
| `spotl-swatch-pride.svg` |
| `spotl-swatch-pure-white.svg` |
| `spotl-swatch-purple.svg` |
| `spotl-swatch-rose-gold.svg` |
| `spotl-swatch-watermelon-pink.svg` |
| `spotl-swatch-white.svg` |

---

## Architectural Decisions

### product-card-link removed

`product-card-link` was a Horizon 2.1.4 custom element that no longer exists in 3.4.0. `spotl-product-card.liquid` was rewritten to use the 3.4.0 approach: `on:click="/handleViewTransition"` on `<product-card>` directly.

### footer-utilities kept as a block

Horizon 3.4.0 promoted `footer-utilities` from a block inside the footer section to a standalone section. Spotlight's live theme uses it as a block. `spotl-footer-utilities.liquid` stays as a block to preserve the live structure and content.

### search_visibility.hidden filter

`spotl-main-collection.liquid` and `spotl-product-list.liquid` filter out products with the `search_visibility.hidden` metafield set to `true`. This is Spotlight's mechanism for hiding products from listings without unpublishing them.

### Files deleted during migration (were 2.1.4 base, not Spotlight custom)

| Deleted file | Reason |
|---|---|
| `spotl-product-card-link.js` | 2.1.4 base `product-card-link.js`. 3.4.0 uses `product-card.js` with `on:click` instead |
| `spotl-critical.js` | 2.1.4 base `critical.js`. 3.4.0 splits this into `overflow-list.js` and `header.js` |
| `spotl-account-login-actions.js` | Only referenced from `account-actions.liquid` which was not migrated |
| `spotl-reviews-rating-bar.js` | Not referenced anywhere in working theme files |
