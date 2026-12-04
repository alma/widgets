import type { Decorator } from '@storybook/web-components-vite'

import hostilePageCss from '@/test/fixtures/hostile-page.css?raw'

const MERCHANT_CSS: Record<string, string> = {
  hostile: hostilePageCss,
}
const STYLE_ID = 'merchant-css'

// The merchant rules go in the page's <head>, as on a merchant page.
export const withMerchantCss: Decorator = (story, { globals }) => {
  document.getElementById(STYLE_ID)?.remove()
  const css = MERCHANT_CSS[globals.merchantCss]
  if (css) {
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = css
    document.head.append(style)
  }
  return story()
}
