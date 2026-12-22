import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'

import type { IntlShape } from '@/shared/i18n/i18n.types'
import skipLinksCss from '@/widgets/eligibility-modal/templates/skip-links/skip-links.css?inline'
import { skipLinksMessages } from '@/widgets/eligibility-modal/templates/skip-links/skip-links.messages'

export const skipLinksStyles: CSSResult = unsafeCSS(skipLinksCss)

export interface SkipLink {
  href: string
  label: string
}

export interface SkipLinksParams {
  skipLinks: SkipLink[]
  intl: IntlShape
}

const handleSkipLinkClick = (event: MouseEvent) => {
  const link = event.currentTarget as HTMLAnchorElement
  const href = link.getAttribute('href')
  if (!href?.startsWith('#')) {
    return
  }
  // Else the browser adds the hash to the URL of the merchant's page.
  event.preventDefault()
  // document.getElementById doesn't look inside a shadow root.
  const root = link.getRootNode() as Document | ShadowRoot
  const targetElement = root.getElementById(href.substring(1))
  if (!targetElement) {
    return
  }
  targetElement.focus()
}

const skipLinkTemplate = ({ href, label }: SkipLink) =>
  html`<li class="skip-link-item">
    <a href=${href} class="skip-link" @click=${handleSkipLinkClick}>${label}</a>
  </li>`

export const skipLinksTemplate = ({ skipLinks, intl }: SkipLinksParams): TemplateResult => {
  const ariaLabel = intl.formatMessage(skipLinksMessages.navigationAriaLabel)
  return html`<nav class="skip-links" role="navigation" aria-label=${ariaLabel}>
    <ul class="skip-links-list">
      ${skipLinks.map(skipLinkTemplate)}
    </ul>
  </nav>`
}
