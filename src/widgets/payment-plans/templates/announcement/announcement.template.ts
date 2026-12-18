import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'

import announcementCss from '@/widgets/payment-plans/templates/announcement/announcement.css?inline'

export const announcementStyles: CSSResult = unsafeCSS(announcementCss)

export interface AnnouncementParams {
  text: string
}

// A root of its own, next to the widget's. On one line, so the region holds no whitespace between
// announcements.
export const announcementTemplate = ({ text }: AnnouncementParams): TemplateResult =>
  html`<div role="alert" aria-live="assertive" class="root announce-text">${text}</div>`
