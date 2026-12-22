import { html, type TemplateResult } from 'lit'

import type { IntlShape } from '@/shared/i18n/i18n.types'
import { cardMessages } from '@/shared/templates/card-logos/cards.messages'

export interface MastercardParams {
  intl: IntlShape
}

// The Design System's drawing, at the size of the mockups.
export const mastercardTemplate = ({ intl }: MastercardParams): TemplateResult =>
  html`<svg
    xmlns="http://www.w3.org/2000/svg"
    width="32"
    height="32"
    viewBox="0 0 40 40"
    fill="none"
    aria-label=${intl.formatMessage(cardMessages.mastercard)}
    role="img"
  >
    <path
      d="M0 8C0 3.58172 3.58172 0 8 0H32C36.4183 0 40 3.58172 40 8V32C40 36.4183 36.4183 40 32 40H8C3.58172 40 0 36.4183 0 32V8Z"
      fill="white"
    />
    <path
      fill-rule="evenodd"
      d="M20.1071 27.2093C18.507 28.5803 16.4314 29.408 14.1633 29.408C9.10257 29.408 5 25.2872 5 20.204C5 15.1208 9.10257 11 14.1633 11C16.4314 11 18.507 11.8277 20.1071 13.1987C21.7073 11.8277 23.7829 11 26.0509 11C31.1117 11 35.2143 15.1208 35.2143 20.204C35.2143 25.2872 31.1117 29.408 26.0509 29.408C23.7829 29.408 21.7073 28.5803 20.1071 27.2093Z"
      fill="#ED0006"
    />
    <path
      fill-rule="evenodd"
      d="M20.1071 27.2093C22.0774 25.5211 23.3267 23.0091 23.3267 20.204C23.3267 17.3989 22.0774 14.8869 20.1071 13.1987C21.7073 11.8277 23.7829 11 26.0509 11C31.1117 11 35.2143 15.1208 35.2143 20.204C35.2143 25.2872 31.1117 29.408 26.0509 29.408C23.7829 29.408 21.7073 28.5803 20.1071 27.2093Z"
      fill="#F9A000"
    />
    <path
      fill-rule="evenodd"
      d="M20.1072 13.1988C22.0774 14.8869 23.3267 17.3989 23.3267 20.204C23.3267 23.0091 22.0774 25.5211 20.1072 27.2092C18.137 25.5211 16.8877 23.0091 16.8877 20.204C16.8877 17.3989 18.137 14.8869 20.1072 13.1988Z"
      fill="#FF5E00"
    />
  </svg>`
