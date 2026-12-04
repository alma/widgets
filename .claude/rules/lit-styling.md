---
paths:
  - "src/widgets/**"
  - "src/shared/**"
  - "src/merchant-css.browser.test.ts"
---

# Styling in Shadow DOM

Each element applies its CSS inside its own shadow root, so the page's CSS rules don't apply to the widget and the widget's rules don't apply to the page. Only inherited properties, custom properties and the root font size cross the boundary, and STYLE-10 and STYLE-11 stop them. Merchants change the widget only through the options of `add()` (ARCH-25). These rules override generic Lit advice where it differs.

Generic advice that doesn't apply here: styling the host through `:host`, parts and `::part`, slots and `::slotted`, and custom properties offered as a theme.

## Where the CSS lives

- **STYLE-01** An element's CSS applies inside its shadow root only. Nothing goes to the page apart from the font declarations, which only work at document level: no other `<style>` or `<link>` in the document, no `document.adoptedStyleSheets`, and no style on an element outside the shadow root, apart from the host's `display` of STYLE-05 and the scroll lock that the open modal sets on the page. Inside the shadow root, no inline style either: no `style` binding, `styleMap` or `element.style` write. Why: the shadow root keeps the page's CSS rules out and ours in, which is what stops merchant CSS from breaking the widget. Chromium ignores a font declared inside a shadow root, so fonts are the one exception. A `style` binding writes the `style` attribute, which a strict `style-src` policy blocks, and the stylesheets stay the one place that holds the widget's look. Check: review.
- **STYLE-10** Each custom property that the CSS declares or reads with `var()` is named `--alma-*` and is declared inside the shadow root, on each element at its top level. Those elements also reset every inherited property with `all: initial`, then set again the ones the widget needs, `display` included. `all` leaves custom properties alone, so the declarations on those elements still apply. `shared/styles/` holds the reset and the declarations, on the `root` class that each element at the top of a shadow root gets, and `sharedStyles` comes first in an element's `static styles`. No custom property is declared on `:root`, on the host or anywhere else on the page. Why: inherited properties and custom properties cross the shadow boundary, so a value that the page sets on an ancestor would reach the widget. A reset and a declaration inside the root win over it, and the prefix keeps our names apart from the page's. Check: lint for the prefix of declarations, review for the rest.
- **STYLE-11** Sizes use `em`, `%` or `px`, never `rem`. Why: `rem` reads the font size of the page's `<html>` element through the shadow boundary, so a merchant's `html { font-size: 62.5% }` would shrink the widget. Check: lint.
- **STYLE-05** The host gets `display: contents` through the CSSOM, never by writing the `style` attribute. `ShadowDomElement` of `shared/custom-elements/` does it. Why: the host adds no box to the merchant's layout, and a strict `style-src` policy blocks the `style` attribute. Check: unit test.

## How CSS and fonts load

- **STYLE-12** CSS comes from plain `.css` files, never CSS modules. A template or controller exports `<part>Styles`, created once at module level, when it or a template it calls has CSS: the styles of the templates it calls, then its own `?inline` file through `unsafeCSS`, if it has one. An element lists `sharedStyles`, then the styles of the controllers and templates it renders, such as `[sharedStyles, plansContentStyles, paymentPlanInfoTextStyles]`. Class names are kebab-case strings, such as `plan-button`. `unsafeCSS` only takes a `?inline` import of one of our `.css` files, never a string built at runtime. Why: `?inline` returns a string with no class map. Lit drops a repeated style by object identity and keeps its last copy, so a template that two parents call is adopted once, but its rules may come after a parent's: a parent overrides a child with a more specific selector, never by order. `unsafeCSS` checks nothing, so only a file inlined at build time is safe. Safari before 16.4 has no `adoptedStyleSheets`, so Lit adds a `<style>` element, and a page with a strict `style-src` policy must set `window.litNonce`. Check: review.
- **STYLE-13** No `@font-face` in the CSS of a shadow root. The element calls `loadFonts()` from `shared/fonts/` in `connectedCallback`. It adds each face with `FontFace` and `document.fonts.add()`, and skips a family that the page already has. Why: browsers ignore `@font-face` inside a shadow root, and a face in `document.fonts` works in every shadow root of the page. Skipping a family already there avoids loading Venn twice on a page that also loads 4.x. Check: review.

## Selectors

- **STYLE-06** Selector specificity stays at most `0,3,0`, apart from the `.sr-only` rules scoped by ID. Why: low, even weights let a state or a variant override a rule of ours without extra selectors or `!important`. Check: lint.
- **STYLE-07** No `:host`, `:host-context`, `::part` or `::slotted`, and no bare type selector, `@layer` or `:where()`. Selectors such as `.info p`, `.buttons > button` and `h2.title` stay allowed. Why: a page rule that targets the host element wins over `:host`, so the reset and the custom properties go on the elements at the top of the shadow root (STYLE-10). `::part` and `::slotted` serve parts and slots, which the widget doesn't offer (ARCH-25). Bare type selectors reach whatever a later template adds, and `@layer` and `:where()` change which of our rules wins. Check: lint.
- **STYLE-08** No `!important`. Why: inside the shadow root, no page rule competes with ours, and an `!important` rule wins over every later rule of ours, so no state or variant can change it. Check: lint.
