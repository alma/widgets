import { html, type TemplateResult } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'

export type AlmaLogoPillSize = 'sm' | 'md' | 'lg'

export interface AlmaLogoPillParams {
  monochrome: boolean
  size: AlmaLogoPillSize
  // A hook that merchants' tests already use on the badge's logo.
  testId?: string
}

// Figma sizes: inline, badge, modal header.
const PILL_SIZES: Record<AlmaLogoPillSize, { width: number; height: number }> = {
  sm: { width: 44, height: 22 },
  md: { width: 60, height: 30 },
  lg: { width: 68, height: 34 },
}

// Same label in every language, so no Crowdin key.
export const almaLogoPillTemplate = ({
  monochrome,
  size,
  testId,
}: AlmaLogoPillParams): TemplateResult => {
  const { width, height } = PILL_SIZES[size]
  return html`<svg
    data-testid=${ifDefined(testId)}
    width=${width}
    height=${height}
    viewBox="0 0 60 30"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="Alma Logo"
  >
    <rect
      width="60"
      height="30"
      rx="14.877"
      fill=${monochrome ? 'var(--alma-surface-black)' : 'var(--alma-icon-alma)'}
    />
    <path
      d="M48.556 11.7476V13.0129C47.8405 12.0935 46.7991 11.5185 45.5637 11.5185C43.1808 11.5185 41.3345 13.6516 41.3345 16.2838C41.3345 18.9161 43.1808 21.0492 45.5637 21.0492C46.8855 21.0492 47.9845 20.3923 48.7015 19.3576V20.8216H50.9798V11.7476H48.5544H48.556ZM46.1579 18.7765C44.833 18.7765 43.7598 17.6599 43.7598 16.2838C43.7598 14.9078 44.833 13.7911 46.1579 13.7911C47.4827 13.7911 48.556 14.9078 48.556 16.2838C48.556 17.6599 47.4827 18.7765 46.1579 18.7765ZM21.5326 9.23061H23.958V20.8216H21.5326V9.23061ZM26.2754 15.677C26.2754 13.1813 27.8064 11.5185 29.9255 11.5185C31.2428 11.5185 32.2812 12.1041 32.9087 13.1008C33.5363 12.1041 34.5746 11.5185 35.8919 11.5185C38.011 11.5185 39.542 13.1813 39.542 15.677V20.8201H37.1167V15.4145C37.1167 14.442 36.4725 13.8063 35.619 13.8063C34.7656 13.8063 34.1214 14.442 34.1214 15.4145V20.8201H31.696V15.4145C31.696 14.442 31.0518 13.8063 30.1984 13.8063C29.345 13.8063 28.7007 14.442 28.7007 15.4145V20.8201H26.2754V15.677ZM17.5561 11.8416C16.9831 9.68879 15.7689 9 14.6123 9C13.4557 9 12.2431 9.68879 11.6686 11.8416L9.17651 20.8216H11.6337C12.0339 19.3227 13.2678 18.4852 14.6138 18.4852C15.9599 18.4852 17.1923 19.3211 17.594 20.8216H20.0512L17.5561 11.8416ZM14.6123 16.3931C13.8301 16.3931 13.1207 16.6904 12.5993 17.1714L14.006 11.9463C14.1409 11.4472 14.3395 11.2879 14.6123 11.2879C14.8852 11.2879 15.0837 11.4472 15.2187 11.9463L16.6269 17.1714C16.1054 16.6889 15.3945 16.3915 14.6123 16.3915V16.3931Z"
      fill="var(--alma-icon-inverted)"
    />
  </svg>`
}
