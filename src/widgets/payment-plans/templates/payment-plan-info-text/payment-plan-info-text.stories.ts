import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { html } from 'lit'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import {
  mockP1XEligiblePlan,
  mockP2XEligiblePlan,
  mockP3XEligiblePlanWithFees,
  mockP4XAboveMaxDisplayPlan,
  mockP10XBelowMinDisplayPlan,
  mockP10XEligiblePlan,
  mockPayLater30DaysEligiblePlan,
  mockPayLater30DaysEligiblePlanWithFees,
} from '@/test/fixtures/plans'
import {
  paymentPlanInfoTextStyles,
  paymentPlanInfoTextTemplate,
} from '@/widgets/payment-plans/templates/payment-plan-info-text/payment-plan-info-text.template'

type InfoTextArgs = { plan: EligibilityPlanToDisplay }

const meta: Meta<InfoTextArgs> = {
  parameters: { shadowStyles: paymentPlanInfoTextStyles },
  // The root class gives it the reset and the custom properties.
  render: ({ plan }, { globals }) => {
    const infoText = paymentPlanInfoTextTemplate({ plan, intl: createIntl(globals.locale) })
    return html`<div class="root">${infoText}</div>`
  },
}

export default meta

type Story = StoryObj<InfoTextArgs>

export const IneligibleAboveMax: Story = { args: { plan: mockP4XAboveMaxDisplayPlan } }

export const IneligibleBelowMin: Story = { args: { plan: mockP10XBelowMinDisplayPlan } }

export const PayLater: Story = { args: { plan: mockPayLater30DaysEligiblePlan } }

export const PayLaterWithFees: Story = { args: { plan: mockPayLater30DaysEligiblePlanWithFees } }

export const PayNow: Story = { args: { plan: mockP1XEligiblePlan } }

export const Credit: Story = { args: { plan: mockP10XEligiblePlan } }

export const SameAmountInstallments: Story = { args: { plan: mockP2XEligiblePlan } }

export const DifferentAmountInstallments: Story = { args: { plan: mockP3XEligiblePlanWithFees } }
