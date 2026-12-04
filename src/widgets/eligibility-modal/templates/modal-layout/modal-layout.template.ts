import type { CSSResultGroup, TemplateResult } from 'lit'

import {
  type DesktopLayoutParams,
  desktopLayoutStyles,
  desktopLayoutTemplate,
} from '@/widgets/eligibility-modal/templates/modal-layout/desktop-layout/desktop-layout.template'
import {
  mobileLayoutStyles,
  mobileLayoutTemplate,
} from '@/widgets/eligibility-modal/templates/modal-layout/mobile-layout/mobile-layout.template'

export const modalLayoutStyles: CSSResultGroup = [desktopLayoutStyles, mobileLayoutStyles]

export interface ModalLayoutParams extends DesktopLayoutParams {
  // Whether desktopMediaQuery matches.
  isBigScreen: boolean
}

export const modalLayoutTemplate = ({
  isBigScreen,
  ...params
}: ModalLayoutParams): TemplateResult =>
  isBigScreen ? desktopLayoutTemplate(params) : mobileLayoutTemplate(params)
