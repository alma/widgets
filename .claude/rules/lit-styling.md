---
paths:
  - "src/widgets/**"
  - "src/shared/**"
  - "src/main.css"
  - "src/merchant-css.browser.test.ts"
---

# Styling in Shadow DOM

Each element applies its CSS inside its own shadow root, so the page's CSS rules don't apply to the widget and the widget's rules don't apply to the page. Only inherited properties, custom properties and the root font size cross the boundary, and STYLE-10 and STYLE-11 stop them. Merchants change the widget only through the options of `add()` (ARCH-25). These rules override generic Lit advice where it differs.

Generic advice that doesn't apply here: styling the host through `:host`, parts and `::part`, slots and `::slotted`, and custom properties offered as a theme.

## Where the CSS lives

- **STYLE-01** An element's CSS applies inside its shadow root only. Nothing goes to the page apart from the font declarations, which only work at document level: no other `<style>` or `<link>` in the document, no `document.adoptedStyleSheets`, and no style on an element outside the shadow root, apart from the host's `display` of STYLE-05 and the scroll lock that the open modal sets on the page. Inside the shadow root, no inline style either: no `style` binding, `styleMap` or `element.style` write. Why: the shadow root keeps the page's CSS rules out and ours in, which is what stops merchant CSS from breaking the widget. Chromium ignores a font declared inside a shadow root, so fonts are the one exception. A `style` binding writes the `style` attribute, which a strict `style-src` policy blocks, and the stylesheets stay the one place that holds the widget's look. Check: review.
- **STYLE-10** Each custom property that the CSS declares or reads with `var()` is named `--alma-*` and is declared inside the shadow root, on each element at its top level. Those elements also reset every inherited property with `all: initial`, then set again the ones the widget needs, `display` included. `all` leaves custom properties alone, so the declarations on those elements still apply. `shared/styles/` holds the reset and the declarations, on the `root` class that each element at the top of a shadow root gets, and `sharedStyles` comes first in an element's `static styles`. No custom property is declared on `:root`, on the host or anywhere else on the page. Why: inherited properties and custom properties cross the shadow boundary, so a value that the page sets on an ancestor would reach the widget. A reset and a declaration inside the root win over it, and the prefix keeps our names apart from the page's. Check: lint for the prefix of declarations, review for the rest.
- **STYLE-11** Sizes use `em`, `%` or `px`, never `rem`. Why: `rem` reads the font size of the page's `<html>` element through the shadow boundary, so a merchant's `html { font-size: 62.5% }` would shrink the widget. Check: lint.
- **STYLE-05** The host gets `display: contents` through the CSSOM, never by writing the `style` attribute. The base classes of `shared/custom-elements/` do it. Why: the host adds no box to the merchant's layout, and a strict `style-src` policy blocks the `style` attribute. Check: unit test.

## How CSS and fonts load

- **STYLE-12** An element in its shadow root takes its CSS from plain `.css` files, one per template, never from CSS modules. The element imports each file with `?inline` and lists it in `static styles` through `unsafeCSS`. Templates write the class names as kebab-case strings, such as `plan-button`. `unsafeCSS` only takes a `?inline` import of one of our own `.css` files, never a string built at runtime from an option, an API response or the page. Why: with `?inline`, Vite returns the CSS as a string and no class map, so templates write the class names as the CSS does. `unsafeCSS` doesn't check what it gets, and it is safe here only because the string is a file of this repository, inlined at build time. Safari before 16.4 has no `adoptedStyleSheets`. There, Lit adds a `<style>` element to the shadow root instead, and a page with a strict `style-src` policy must set `window.litNonce`. Check: review.
- **STYLE-13** No `@font-face` in the CSS of a shadow root. The element calls `loadFonts()` from `shared/fonts/` in `connectedCallback`. It adds each face with `FontFace` and `document.fonts.add()`, and skips a family that the page already has. Why: browsers ignore `@font-face` inside a shadow root, and a face in `document.fonts` works in every shadow root of the page. Skipping a family already there avoids loading Venn twice on a page that also loads 4.x. Check: review.

## Selectors

- **STYLE-06** Selector specificity stays at most `0,3,0`, apart from the `.sr-only` rules scoped by ID. Why: low, even weights let a state or a variant override a rule of ours without extra selectors or `!important`. Check: lint.
- **STYLE-07** No `:host`, `:host-context`, `::part` or `::slotted`, and no bare type selector, `@layer` or `:where()`. Selectors such as `.info p`, `.buttons > button` and `h2.title` stay allowed. Why: a page rule that targets the host element wins over `:host`, so the reset and the custom properties go on the elements at the top of the shadow root (STYLE-10). `::part` and `::slotted` serve parts and slots, which the widget doesn't offer (ARCH-25). Bare type selectors reach whatever a later template adds, and `@layer` and `:where()` change which of our rules wins. Check: lint.
- **STYLE-08** No `!important`. Why: inside the shadow root, no page rule competes with ours, and an `!important` rule wins over every later rule of ours, so no state or variant can change it. Check: lint.

## Elements still in light DOM

This section goes when the last element moves into its shadow root.

An element that extends `LightDomElement` renders in light DOM, and so does the CSS of the templates it renders. That CSS stays in its CSS modules and in `src/main.css`, which the build ships as `widgets.css` and which declares the custom properties on `:root`. STYLE-03 of `architecture.md` and the rules below describe it. Of STYLE-10, only the `--alma-` prefix applies to it already: STYLE-01, the rest of STYLE-10 and STYLE-11 to STYLE-13 don't apply to it yet. A change to it leaves it there: moving it is a change of its own.

- **STYLE-04** Templates import the CSS-module class maps and bind them with `classMap`. Why: the build renames each CSS-module class, so a class written as a string matches no rule of `widgets.css`. Unit tests keep the class names as they are (`classNameStrategy: 'non-scoped'`), so only the build shows that mistake. Check: review.
