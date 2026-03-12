# Performance Audit — Horizon 3.4.0

## Methodology

This audit was performed against the clean Horizon 3.4.0 theme (`clean/`) with cross-reference to the deployed Spotlight working theme (`working/`). Each finding was manually verified in source before being listed. Several findings from initial automated analysis were ruled out as false positives after code review — those are documented at the end.

---

## Clean Theme Findings

### 1. card-gallery.liquid — Operator Precedence Bug

**File:** `clean/snippets/card-gallery.liquid:137`
**Severity:** High
**Impact:** All product card images in the first four sections of any page load eagerly instead of lazily.

#### Problem

Liquid's `and` and `or` operators have equal precedence and evaluate left-to-right. The condition on line 137:

```liquid
if forloop.first and section.index == null or section.index < 5
  assign loading = 'eager'
```

resolves as:

```
(forloop.first AND section.index == null) OR (section.index < 5)
```

The intended logic was: *only the first image in the first card of an early section should load eagerly*. Instead, for any section where `section.index < 5` (sections 1–4), **every** image in every card is assigned `loading = 'eager'` regardless of its position in the loop. On a collection page with 24+ products, all of those product images load eagerly even if they are well below the fold.

Liquid has no parentheses support in conditionals, so the fix requires an intermediate variable.

#### Fix

```liquid
{% comment %} Before (buggy) {% endcomment %}
if forloop.first and section.index == null or section.index < 5
  assign loading = 'eager'
  assign sizes = image_sizes
endif
```

```liquid
{% comment %} After (fixed) {% endcomment %}
assign is_early_section = false
if section.index == null or section.index < 5
  assign is_early_section = true
endif

if forloop.first and is_early_section
  assign loading = 'eager'
  assign sizes = image_sizes
endif
```

#### Verification

Inspect any collection page in DevTools → Elements. Images in product cards beyond the first position should show `loading="lazy"`. Previously all cards in sections 1–4 would show `loading="eager"`.

---

### 2. meta-tags.liquid — OG Images Served at Full Resolution

**File:** `clean/snippets/meta-tags.liquid:58,62`
**Severity:** Medium
**Impact:** Social platforms fetch and cache full-resolution upload images when a page is shared, wasting bandwidth and slowing link preview generation.

#### Problem

The `image_url` filter without a `width:` parameter returns a URL for the original uploaded image — potentially a 3000px+ JPEG weighing several megabytes. Social crawlers (Facebook, Twitter/X, LinkedIn, WhatsApp) fetch this URL when generating link previews. The recommended OG image size is 1200×630px.

```liquid
{% comment %} Current — serves original resolution {% endcomment %}
<meta
  property="og:image"
  content="http:{{ page_image | image_url }}"
>
<meta
  property="og:image:secure_url"
  content="https:{{ page_image | image_url }}"
>
<meta
  property="og:image:width"
  content="{{ page_image.width }}"
>
<meta
  property="og:image:height"
  content="{{ page_image.height }}"
>
```

#### Fix

Constrain to 1200px wide and compute the proportional height so the `og:image:width`/`og:image:height` values remain accurate for the served image:

```liquid
{% comment %} Fixed — constrained to 1200px {% endcomment %}
{%- if page_image -%}
  {%- liquid
    assign og_image_width = 1200
    assign og_image_height = page_image.height | times: 1200.0 | divided_by: page_image.width | round
  -%}
  <meta
    property="og:image"
    content="http:{{ page_image | image_url: width: og_image_width }}"
  >
  <meta
    property="og:image:secure_url"
    content="https:{{ page_image | image_url: width: og_image_width }}"
  >
  <meta
    property="og:image:width"
    content="{{ og_image_width }}"
  >
  <meta
    property="og:image:height"
    content="{{ og_image_height }}"
  >
{%- endif -%}
```

#### Verification

Use the [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) or [Twitter Card Validator](https://cards-dev.twitter.com/validator) on a product or page URL. Confirm the image URL returned contains `width=1200` and that the fetched image is approximately 1200px wide.

---

### 3. Missing Shopify CDN Preconnect

**File:** `clean/snippets/scripts.liquid` (no preconnect hints present)
**Severity:** Medium
**Impact:** 100–300ms added to first CDN resource load on cold connections due to DNS + TCP + TLS setup time.

#### Problem

All Shopify theme assets (JS, CSS, images) are served from `cdn.shopify.com`. Theme fonts come from `fonts.shopifycdn.com`. Neither domain has a `preconnect` hint in the theme's `<head>`, meaning the browser must perform a full connection handshake before it can download the first CDN resource.

For reference, the theme does correctly include preconnect for the Shopify Payments font provider via the `stylesheets.liquid` output, but the main CDN domains are absent.

#### Fix

Add to the `<head>` before any asset or script tags:

```html
<link rel="preconnect" href="https://cdn.shopify.com" crossorigin>
<link rel="preconnect" href="https://fonts.shopifycdn.com" crossorigin>
```

The `crossorigin` attribute is required because font and module requests use CORS.

#### Verification

Open DevTools → Network tab → filter by domain → `cdn.shopify.com`. Look at the connection timing for the first request. With preconnect in place, the DNS/Connect/SSL phases should be eliminated from that first resource's waterfall (they will have already completed speculatively).

---

### 4. view-transitions.js — Render Blocker on Slow Connections

**File:** `clean/assets/view-transitions.js:9`
**Severity:** Medium
**Impact:** Up to 1.8 seconds of blank screen on slow 4G / 3G connections when page transitions are enabled.

#### Problem

When `settings.transition_to_main_product` or `settings.page_transition_enabled` is on, `view-transitions.js` is loaded with `blocking="render"`. Inside the script, the render blocker element is removed either when `#MainContent` appears in the DOM, or after a fixed 1800ms timeout:

```js
// Current — fixed 1800ms regardless of connection speed
const RENDER_BLOCKER_TIMEOUT_MS = Math.max(0, 1800 - performance.now());

setTimeout(() => {
  viewTransitionRenderBlocker?.remove();
}, RENDER_BLOCKER_TIMEOUT_MS);
```

The script correctly skips blocking for `prefers-reduced-motion` and low-power devices, but it has no awareness of network conditions. On slow connections, where content takes longer to arrive, the 1.8s timeout is more likely to be reached — resulting in a near-blank screen for the full 1.8 seconds before the user sees anything.

#### Fix

Use the Network Information API to detect slow connections and reduce the timeout to 800ms:

```js
// Fixed — adaptive timeout based on connection speed
const connection = navigator.connection;
const isSlowConnection =
  connection && (connection.saveData || ['slow-2g', '2g', '3g'].includes(connection.effectiveType));
const targetMs = isSlowConnection ? 800 : 1800;
const RENDER_BLOCKER_TIMEOUT_MS = Math.max(0, targetMs - performance.now());

setTimeout(() => {
  viewTransitionRenderBlocker?.remove();
}, RENDER_BLOCKER_TIMEOUT_MS);
```

**Browser support note:** `navigator.connection` is supported in Chromium-based browsers (~72% of users). Safari and Firefox will fall through to the standard 1800ms timeout unchanged.

#### Verification

In DevTools, open the Network tab → throttle to "Slow 4G". Enable CPU throttle (4× slowdown). Navigate between pages with view transitions enabled. Record a Performance trace and compare Time to First Contentful Paint with and without the fix. With the fix, slow-connection users should see content within ~800ms of navigation instead of waiting the full 1800ms.

---

## False Positives (Investigated but Not Actioned)

The following were flagged during initial analysis but confirmed to already be correctly handled in the theme:

| Finding | Resolution |
|---|---|
| Missing WebP/AVIF image format | Shopify's CDN automatically negotiates WebP/AVIF via the HTTP `Accept` header — no explicit `format:` parameter is needed in `image_url` filters |
| Missing `font-display` property | Fully implemented in `theme-styles-variables.liquid:46–121` using `{% raw %}{{ font | font_face: font_display: 'swap' }}{% endraw %}` for all four font families |
| Product card images not lazy-loaded | `card-gallery.liquid:111` assigns `loading = 'lazy'` as the default for all slides before the per-card logic runs |
| Missing `crossorigin` on module scripts | Same-origin module scripts do not require `crossorigin` — it is only needed for cross-origin requests |
| Excessive module preloads | Conditional preloads are already in place in `scripts.liquid:67–84`; the remaining `modulepreload` links do not block rendering |

---

---

## Spotlight Working Theme — Changes Applied

The following files were created or modified in `working/` to apply the above fixes. All changes follow the `spotl-` prefix migration rules. The one exception (`view-transitions.js`) is documented with its reason.

---

### 1. New: `working/snippets/spotl-card-gallery.liquid`

Copy of `clean/snippets/card-gallery.liquid` with the operator precedence bug fixed at line 137. The intermediate `is_early_section` variable ensures only the first image in the first card of an early section loads eagerly.

**Key change (lines 137–146 in the original, now expanded):**

```liquid
{% comment %} Replaced single buggy condition with intermediate variable {% endcomment %}
assign is_early_section = false
if section.index == null or section.index < 5
  assign is_early_section = true
endif

if forloop.first and is_early_section
  assign loading = 'eager'
  assign sizes = image_sizes
endif
```

---

### 2. Modified: `working/blocks/_spotl-product-card-gallery.liquid:22`

Updated the `render` call to use `spotl-card-gallery` instead of `card-gallery`:

```liquid
{% comment %} Before {% endcomment %}
{% render 'card-gallery', children: children, has_applied_colour_filter: has_applied_colour_filter %}

{% comment %} After {% endcomment %}
{% render 'spotl-card-gallery', children: children, has_applied_colour_filter: has_applied_colour_filter %}
```

---

### 3. Modified: `working/snippets/spotl-stylesheets.liquid`

Added Shopify CDN preconnect hints. These render in `<head>` before all stylesheet and script tags:

```liquid
{% comment %} Added at top of file {% endcomment %}
<link rel="preconnect" href="https://cdn.shopify.com" crossorigin>
<link rel="preconnect" href="https://fonts.shopifycdn.com" crossorigin>
{{ 'spotl-styles.css' | asset_url | stylesheet_tag: preload: true }}
```

---

### 4. New: `working/snippets/spotl-meta-tags.liquid`

Full replacement for `meta-tags.liquid` with OG image width constraint. The only changes from the clean version are in the `{%- if page_image -%}` block:

```liquid
{%- if page_image -%}
  {%- liquid
    assign og_image_width = 1200
    assign og_image_height = page_image.height | times: 1200.0 | divided_by: page_image.width | round
  -%}
  <meta property="og:image"            content="http:{{ page_image | image_url: width: og_image_width }}">
  <meta property="og:image:secure_url" content="https:{{ page_image | image_url: width: og_image_width }}">
  <meta property="og:image:width"      content="{{ og_image_width }}">
  <meta property="og:image:height"     content="{{ og_image_height }}">
{%- endif -%}
```

### 4a. Modified: `working/layout/theme.liquid:29`

Switched the meta-tags render call to the Spotlight version:

```liquid
{% comment %} Before {% endcomment %}
{%- render 'meta-tags' -%}

{% comment %} After {% endcomment %}
{%- render 'spotl-meta-tags' -%}
```

---

### 5. Modified: `working/assets/view-transitions.js`

**Exception to spotl- prefix rule:** `scripts.liquid` (a base file that cannot be renamed) hardcodes `'view-transitions.js' | asset_url`, making a prefixed alternative unreachable. This is the same constraint as `section-rendering-product-card.liquid`. The fix is applied directly to `working/assets/view-transitions.js`.

```js
// Before — fixed 1800ms timeout
const RENDER_BLOCKER_TIMEOUT_MS = Math.max(0, 1800 - performance.now());
```

```js
// After — adaptive timeout: 800ms on slow connections, 1800ms otherwise
const connection = navigator.connection;
const isSlowConnection =
  connection && (connection.saveData || ['slow-2g', '2g', '3g'].includes(connection.effectiveType));
const targetMs = isSlowConnection ? 800 : 1800;
const RENDER_BLOCKER_TIMEOUT_MS = Math.max(0, targetMs - performance.now());
```

---

## Summary

| # | Finding | File(s) changed | Type |
|---|---|---|---|
| 1 | card-gallery operator precedence — all product grid images load eagerly in sections 1–4 | New `spotl-card-gallery.liquid`, edit `_spotl-product-card-gallery.liquid` | New spotl- file |
| 2 | OG images served at full original resolution | New `spotl-meta-tags.liquid`, edit `theme.liquid` | New spotl- file |
| 3 | Missing Shopify CDN preconnect | Edit `spotl-stylesheets.liquid` | spotl- file edit |
| 4 | View-transition render blocker: 1800ms on all connections | Edit `view-transitions.js` | Base file exception |
