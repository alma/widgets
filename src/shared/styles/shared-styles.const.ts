import { unsafeCSS } from 'lit'

import resetCss from '@/shared/styles/reset.css?inline'
import tokensCss from '@/shared/styles/tokens.css?inline'

// First in static styles: the element's own rules then set again what the reset clears.
export const sharedStyles = [unsafeCSS(resetCss), unsafeCSS(tokensCss)]
