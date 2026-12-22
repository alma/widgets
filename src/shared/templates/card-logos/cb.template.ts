import { html, type TemplateResult } from 'lit'

import type { IntlShape } from '@/shared/i18n/i18n.types'
import { cardMessages } from '@/shared/templates/card-logos/cards.messages'
import { withSvgId } from '@/shared/utils/svg-id'

export interface CbParams {
  intl: IntlShape
}

// The Design System's drawing, at the size of the mockups.
export const cbTemplate = ({ intl }: CbParams): TemplateResult =>
  html`${withSvgId(
    'alma-cardcb',
    (gradientId) =>
      html`<svg
        xmlns="http://www.w3.org/2000/svg"
        width="32"
        height="32"
        viewBox="0 0 40 40"
        fill="none"
        aria-label=${intl.formatMessage(cardMessages.cb)}
        role="img"
      >
        <defs>
          <linearGradient
            id=${gradientId}
            x1="13.0287"
            y1="7.20805"
            x2="5.83529"
            y2="29.2905"
            gradientUnits="userSpaceOnUse"
          >
            <stop stop-color="#222E72" />
            <stop offset="0.591647" stop-color="#40CBFF" />
            <stop offset="1" stop-color="#3CB792" />
          </linearGradient>
        </defs>
        <path
          d="M0 8C0 3.58172 3.58172 0 8 0H32C36.4183 0 40 3.58172 40 8V32C40 36.4183 36.4183 40 32 40H8C3.58172 40 0 36.4183 0 32V8Z"
          fill="white"
        />
        <path
          d="M33.069 10.0483H6.53103C5.8264 10.0483 5.25517 10.6195 5.25517 11.3241V28.6759C5.25517 29.3805 5.8264 29.9517 6.53103 29.9517H33.069C33.7736 29.9517 34.3448 29.3805 34.3448 28.6759V11.3241C34.3448 10.6195 33.7736 10.0483 33.069 10.0483Z"
          fill="url(#${gradientId})"
        />
        <path
          fill-rule="evenodd"
          d="M14.8253 19.5937H20.2702C20.2217 18.4297 19.9475 17.2296 19.1158 16.4588C18.125 15.5406 16.3897 15.2 14.8391 15.2C13.2253 15.2 11.4405 15.5736 10.4445 16.5587C9.58568 17.4074 9.4 18.7729 9.4 19.9997C9.4 21.2848 9.76324 22.7796 10.6949 23.6407C11.6856 24.5568 13.291 24.8 14.8391 24.8C16.3431 24.8 17.9722 24.5254 18.9572 23.6556C19.9394 22.7868 20.2788 21.3235 20.2788 19.9997V19.9936H14.8253V19.5937ZM20.6357 19.9938V24.5854H28.21V24.5791C29.3183 24.5194 30.2 23.5311 30.2 22.3176C30.2 21.1037 29.3183 20.052 28.21 19.9917V19.9938H20.6357ZM28.1237 15.3923C29.204 15.3923 30.0613 16.3192 30.0613 17.4889C30.0613 18.5962 29.2739 19.5005 28.2723 19.5938H20.6355V15.3856H27.8848C27.9293 15.3801 27.9813 15.384 28.0322 15.3877C28.0638 15.3899 28.095 15.3923 28.1237 15.3923Z"
          fill="#FEFEFE"
        />
      </svg>`,
  )}`
