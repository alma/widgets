# Alma Widgets

## Changelog 

View all [Changelog](https://github.com/alma/widgets/releases)

Coming from 4.x? Follow the [migration guide](./MIGRATION.md).

## Setup

### Add the widget to your page

```html
<script src="https://cdn.jsdelivr.net/npm/@alma/widgets@5.x/dist/widgets.umd.js"></script>
```

The script holds the styles too, so there is no stylesheet to add.

### Create the container

```html
<div id="alma-widget"></div>
```

### Initialize the widget

```html
<script>
  ;(function () {
    var widgets = Alma.Widgets.initialize('<YOUR MERCHANT ID>', Alma.ApiMode.LIVE)
    widgets.add(Alma.Widgets.PaymentPlans, {
      container: '#alma-widget',
      purchaseAmount: 45000,
    })
  })()
</script>
```

### With a bundler

If you bundle your JavaScript, install the package instead of loading the script from jsDelivr:

```bash
npm install @alma/widgets
```

```ts
import * as Alma from '@alma/widgets'

const widgets = Alma.Widgets.initialize('<YOUR MERCHANT ID>', Alma.ApiMode.LIVE)
widgets.add(Alma.Widgets.PaymentPlans, {
  container: '#alma-widget',
  purchaseAmount: 45000,
})
```

The package includes its TypeScript declarations. Import `@alma/widgets`, not `@alma/widgets/dist/widgets.umd.js`. The UMD file is for `<script>` tags only, and the package doesn't export it, so a bundler that imports it stops with an error.

## Browser support

The widgets run in Chrome 80, Firefox 74, Safari 13.1, Safari on iOS 13.4 and their later versions. The modal needs Firefox 98 or Safari 15.4. See [Browser support](./documentation.md#browser-support), [Content Security Policy](./documentation.md#content-security-policy) if your page has one, and [Files](./documentation.md#files) for the files the package ships.

## Going further

> read the full [documentation](./documentation.md)
