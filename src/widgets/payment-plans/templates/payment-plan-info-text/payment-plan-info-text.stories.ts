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
  mockPayLater30DaysEligiblePlan,
  mockPayLater30DaysEligiblePlanWithFees,
} from '@/test/fixtures/plans'
import { paymentPlanInfoTextTemplate } from '@/widgets/payment-plans/templates/payment-plan-info-text/payment-plan-info-text.template'
import { plansContentStyles } from '@/widgets/payment-plans/templates/plans-content.template'

type InfoTextArgs = { plan: EligibilityPlanToDisplay }

// The badge's CSS gives the text its look.
const meta: Meta<InfoTextArgs> = {
  parameters: { shadowStyles: plansContentStyles },
  // The root class gives it the reset and the custom properties.
  render: ({ plan }, { globals }) => {
    const infoText = paymentPlanInfoTextTemplate({ plan, intl: createIntl(globals.locale) })
    return html`<div class="root"><div class="info">${infoText}</div></div>`
  },
}

export default meta

type Story = StoryObj<InfoTextArgs>

export const IneligibleAboveMax: Story = { args: { plan: mockP4XAboveMaxDisplayPlan } }

export const IneligibleBelowMin: Story = { args: { plan: mockP10XBelowMinDisplayPlan } }

export const PayLater: Story = { args: { plan: mockPayLater30DaysEligiblePlan } }

export const PayLaterWithFees: Story = { args: { plan: mockPayLater30DaysEligiblePlanWithFees } }

export const PayNow: Story = { args: { plan: mockP1XEligiblePlan } }

export const SameAmountInstallments: Story = { args: { plan: mockP2XEligiblePlan } }

export const DifferentAmountInstallments: Story = { args: { plan: mockP3XEligiblePlanWithFees } }
