import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { fn } from 'storybook/test'

import { createIntl } from '@/shared/i18n/create-intl'
import { mockP3XEligiblePlanWithFees } from '@/test/fixtures/plans'
import { modalPortalStyles } from '@/widgets/eligibility-modal/controllers/modal-portal.controller'
import {
  legalFooterStyles,
  legalFooterTemplate,
} from '@/widgets/eligibility-modal/templates/legal-footer/legal-footer.template'
import {
  modalHeaderStyles,
  modalHeaderTemplate,
} from '@/widgets/eligibility-modal/templates/modal-header/modal-header.template'
import {
  type ModalShellParams,
  modalShellStyles,
  modalShellTemplate,
} from '@/widgets/eligibility-modal/templates/modal-shell/modal-shell.template'

type ModalShellArgs = Omit<ModalShellParams, 'intl' | 'children' | 'footer'> & {
  withFooter: boolean
}

const meta: Meta<ModalShellArgs> = {
  render: ({ withFooter, ...args }, { globals }) => {
    const intl = createIntl(globals.locale)
    return modalShellTemplate({
      ...args,
      children: modalHeaderTemplate({ intl }),
      footer: withFooter
        ? legalFooterTemplate({ currentPlan: mockP3XEligiblePlanWithFees, intl })
        : undefined,
      intl,
    })
  },
  parameters: {
    modalContainer: 'frame',
    shadowStyles: [modalPortalStyles, modalShellStyles, modalHeaderStyles, legalFooterStyles],
  },
  args: { onClose: fn() },
}

export default meta

type Story = StoryObj<ModalShellArgs>

// The footer sits at the bottom of the modal, even under a short content.
export const WithFooter: Story = { args: { withFooter: true } }

// As with P1X, which has no legal text.
export const WithoutFooter: Story = { args: { withFooter: false } }
