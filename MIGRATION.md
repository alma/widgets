# Migrate from 4.x to 5.0

5.0 gives the widgets Alma's new look and isolates them from your page's CSS. `initialize()`, `add()` and their options work as in 4.x, so most pages only need steps 1 and 2.

Pages that load `@4.x` from jsDelivr stay on 4.x until you change the URL. A URL without a version, or with `@latest`, moves to 5.0 by itself.

## Checklist

1. [Load 5.x](#1-load-5x)
2. [Remove the stylesheet](#2-remove-the-stylesheet)
3. [Remove your CSS overrides](#3-remove-your-css-overrides), if you have any
4. [Update your Content Security Policy (if needed)](#4-update-your-content-security-policy-if-needed)
5. [Check your callbacks and scripts](#5-check-your-callbacks-and-scripts), if you use `onClose`, `onModalClose` or the widget's DOM
6. [Update your bundle](#6-update-your-bundle), if you install the package from npm
7. [Check the result](#7-check-the-result)

## 1. Load 5.x

```diff
-<script src="https://cdn.jsdelivr.net/npm/@alma/widgets@4.x/dist/widgets.umd.js"></script>
+<script src="https://cdn.jsdelivr.net/npm/@alma/widgets@5.x/dist/widgets.umd.js"></script>
```

If you load `widgets-wc.umd.js`, load `widgets.umd.js` instead. 5.0 doesn't ship `widgets-wc.umd.js`, and since 4.8.0 the two files are identical.

Load only one version per page. If a page loads both, the first script defines the widgets, and a 4.x script loaded first keeps the 4.x look.

## 2. Remove the stylesheet

```diff
-<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@alma/widgets@4.x/dist/widgets.min.css" />
```

5.0 ships neither `widgets.css` nor `widgets.min.css`. The script holds the styles, so a link to either file on `@5.x` returns a 404 error.

The 4.x stylesheet also applied to the rest of your page. Check these two points if your page relied on them:

- It set custom properties on `:root`, such as `--alma-orange`, `--off-black` and `--font-base`. If your own CSS uses them, define them yourself.
- It shortened every animation and transition of the page for visitors who ask their system for reduced motion. If you want to keep that, add your own `prefers-reduced-motion` rule.

## 3. Remove your CSS overrides

Each widget now renders in a shadow root, which your page's CSS can't reach. Your overrides do nothing in 5.0, so delete them. No class, ID or custom property replaces them.

Use the options of `add()` instead:

| To change                  | Use                                   |
|:---------------------------|:--------------------------------------|
| The border                 | `hideBorder: true`                    |
| The colour of the logo     | `monochrome: false` for Alma's orange |
| The width                  | `fullWidth: true`                     |
| The height                 | `inline: true`, which shows one line  |

Your CSS still applies to the container, the element you pass to `add()`, so use it to place the widget. For example, this centers it and adds space above and below:

```css
#alma-widget {
  display: flex;
  justify-content: center;
  margin: 16px 0;
}
```

The widget is 376px wide, 8px more than in 4.x. If you stretched it with an override such as `width: 100%` on `.alma-payment-plans-container`, set `fullWidth: true` instead, and it takes the width of its container.

In a narrower container, the widget shrinks to 300px at least, then overflows.

These are the selectors to search for in your CSS and your scripts.

<details>
<summary>Classes, IDs and custom properties of 4.x</summary>

Payment plans:

- `.alma-payment-plans-container`
- `.alma-payment-plans-eligibility-line`
- `.alma-payment-plans-eligibility-options`
- `.alma-payment-plans-not-eligible-option`
- `.alma-payment-plans-payment-info`
- `.alma-payment-plans-active-option`
- `.alma-payment-plans-know-more-action`

Modal:

- `.alma-eligibility-modal-desktop-modal`
- `.alma-eligibility-modal-mobile-modal`
- `.alma-eligibility-modal-left-side`
- `.alma-eligibility-modal-bullet`
- `.alma-eligibility-modal-right-side`
- `.alma-eligibility-modal-title`
- `.alma-eligibility-modal-info`
- `.alma-eligibility-modal-info-message`
- `.alma-eligibility-modal-eligibility-options`
- `.alma-eligibility-modal-active-option`
- `.alma-eligibility-modal-close-button`
- `.alma-eligibility-modal-schedule-details`
- `.alma-eligibility-modal-schedule-total`
- `.alma-eligibility-modal-schedule-credit`
- `.alma-eligibility-modal-card-logos`
- `.alma-eligibility-modal-summary`
- `.ReactModalPortal` and every class that starts with `.ReactModal__`

IDs:

- `#alma-widget-payment-plans-main-container`
- `#alma-widget-modal-main-container`
- `#payment-plans-title`
- `#payment-info-text`

Custom properties set on `:root`:

- `--weight-normal`, `--weight-medium`, `--weight-semi-bold`, `--weight-bold`
- `--alma-orange`, `--alma-blue`, `--alma-yellow`, `--alma-green`, `--alma-red`
- `--soft-orange`, `--soft-blue`, `--soft-yellow`, `--soft-green`, `--soft-red`
- `--white`, `--off-white`, `--light-gray`, `--dark-gray`, `--off-black`, `--black`
- `--font-tiny`, `--font-x-small`, `--font-small`, `--font-base`, `--font-medium`, `--font-large`, `--font-x-large`

</details>

## 4. Update your Content Security Policy (if needed)

Skip this step if your page has no Content Security Policy. If it has one, change only the directives it already sets:

- **`font-src`:** keep or add `https://cdn.almapay.com`. 5.0 loads every font from there. Remove `https://use.typekit.net` if only Alma's widget used it.
- **`style-src`:** remove `https://cdn.jsdelivr.net` if only Alma's stylesheet used it.
- **`connect-src`:** the domains don't change. The widget now calls `/v2/payments/eligibility/browser`, so update your policy, proxy or test mocks if they name the full path `/v2/payments/eligibility`.

The [Content Security Policy](./documentation.md#content-security-policy) section of the documentation lists every source the widgets need.

## 5. Check your callbacks and scripts

**The event of `onClose` and `onModalClose`.** It is now the browser's own `MouseEvent` or `KeyboardEvent`, without the members that 4.x added to it. When the browser closes the modal itself, such as with Android's back gesture, it is the dialog's `close` event, a plain `Event`:

| 4.x                            | 5.0                          |
|:-------------------------------|:-----------------------------|
| `event.persist()`              | Remove it, it did nothing    |
| `event.nativeEvent`            | `event`                      |
| `event.isDefaultPrevented()`   | `event.defaultPrevented`     |
| `event.isPropagationStopped()` | `event.cancelBubble`         |

**Scripts that read or click the widget's DOM.** `document.querySelector()` no longer finds anything inside the widget. Use the options and callbacks of `add()`, and the `open()` and `close()` methods that `add(Alma.Widgets.Modal, options)` returns.

**Click listeners around the widget.** Clicks on the plans and on the link that opens the modal no longer reach your page's own listeners. An analytics script that listens for them on the container stops counting them.

**A hidden container.** The modal now opens inside its container instead of at the end of `<body>`. If the container, or an element around it, has `display: none`, the modal doesn't open. Leave the container visible. It takes no space while it's empty.

## 6. Update your bundle

```bash
npm install @alma/widgets@5
```

**Imports.** Import the package itself. The package now has an `exports` map, so importing `widgets.umd.js` by its path stops the build, and `widgets.css` no longer exists.

```diff
-import '@alma/widgets/dist/widgets.css'
-import * as Alma from '@alma/widgets/dist/widgets.umd.js'
+import * as Alma from '@alma/widgets'
```

**TypeScript.** 4.8.0 has no type declarations, and 5.0 includes them. TypeScript now checks your calls, so a build can report errors that were there before:

- Delete your own `declare module '@alma/widgets'`, if you wrote one.
- `locale` and `cards` accept only the values that the documentation lists. A variable typed `string` or `string[]` is an error.
- An option that the widget doesn't have is an error.

## 7. Check the result

The widgets look different, so check the pages that show them.

**The payment plans**

- The badge has rounded corners, Alma's logo in a pill and the plans on one row.
- A link, "En savoir plus" in French, replaces "Cliquez pour en savoir plus". The logo no longer opens the modal.
- The button of the pay now plan shows "P1X" instead of "Payer maintenant". As in 4.x, the widget shows this plan only if your `plans` option includes it.
- A plan deferred by a month shows "J+30" in French instead of "M+1".
- With `monochrome: false`, the selected plan is no longer orange. The logo still is.

**The modal**

- It has one column, a new title and Alma's new fonts. On a phone, it covers the bottom of the screen.
- It needs Firefox 98 or Safari 15.4. See [Browser support](./documentation.md#browser-support).

**The new inline format**

`inline: true` shows the plans on one line instead of the badge, one plan at a time. It is off by default:

```js
widgets.add(Alma.Widgets.PaymentPlans, {
  container: '#alma-widget',
  purchaseAmount: 45000,
  inline: true,
})
```

If something doesn't work as this guide says, [open an issue](https://github.com/alma/widgets/issues).
