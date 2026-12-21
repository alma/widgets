import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { html } from 'lit'
import { AsyncDirective } from 'lit/async-directive.js'
import { directive } from 'lit/directive.js'
import { fn } from 'storybook/test'

import { StatusResponse } from '@/domain/api/eligibility.const'
import { createIntl } from '@/shared/i18n/create-intl'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import { mockCards, mockDisplayPlansAllEligible } from '@/test/fixtures/plans'
import { MOBILE_MODES } from '@/test/storybook/storybook-modes.const'
import { modalPortalStyles } from '@/widgets/eligibility-modal/controllers/modal-portal.controller'
import {
  type ModalContentParams,
  modalContentStyles,
  modalContentTemplate,
} from '@/widgets/eligibility-modal/templates/modal-content.template'

type ModalContentArgs = Omit<ModalContentParams, 'intl'>

// Keeps the selected plan and re-renders its own part. No wrapper element: the shell is a flex
// child of the modal's frame, or its content can't scroll.
class InteractiveModalContent extends AsyncDirective {
  render(args: ModalContentArgs, intl: IntlShape) {
    return this.templateAt(args.currentPlanIndex, args, intl)
  }

  private templateAt(currentPlanIndex: number, args: ModalContentArgs, intl: IntlShape) {
    const setCurrentPlanIndex = (index: number) => {
      args.setCurrentPlanIndex(index)
      this.setValue(this.templateAt(index, args, intl))
    }
    return modalContentTemplate({ ...args, currentPlanIndex, setCurrentPlanIndex, intl })
  }
}

const interactiveModalContent = directive(InteractiveModalContent)

const meta: Meta<ModalContentArgs> = {
  render: (args, { globals }) => html`${interactiveModalContent(args, createIntl(globals.locale))}`,
  parameters: {
    modalContainer: 'frame',
    shadowStyles: [modalPortalStyles, modalContentStyles],
    // Each story has a desktop modal and a mobile bottom sheet.
    chromatic: { modes: MOBILE_MODES },
  },
  args: {
    // Without pay-now, so the first plan is deferred.
    eligiblePlans: mockDisplayPlansAllEligible.slice(1),
    status: StatusResponse.SUCCESS,
    currentPlanIndex: 0,
    setCurrentPlanIndex: fn(),
    cards: mockCards,
    onClose: fn(),
  },
}

export default meta

type Story = StoryObj<ModalContentArgs>

export const Pending: Story = {
  args: { eligiblePlans: [], status: StatusResponse.PENDING },
}

// Opened on 4x with fees, as in the mockups.
export const SeveralPlans: Story = { args: { currentPlanIndex: 3 } }

// P1X has no legal text, so the modal has no footer.
export const PayNow: Story = {
  args: { eligiblePlans: mockDisplayPlansAllEligible, currentPlanIndex: 0 },
}

export const NoEligiblePlan: Story = {
  args: { eligiblePlans: [], minAmount: 50_00 },
}

export const Failed: Story = {
  args: { eligiblePlans: [], status: StatusResponse.FAILED },
}
