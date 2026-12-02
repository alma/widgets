import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { html } from 'lit'
import { fn } from 'storybook/test'

import { createIntl } from '@/shared/i18n/create-intl'
import { mockDisplayPlansSingle, mockP10XBelowMinDisplayPlan } from '@/test/fixtures/plans'
import { AlmaPaymentPlans } from '@/widgets/payment-plans/payment-plans.element'
import {
  type PlanButtonParams,
  planButtonTemplate,
} from '@/widgets/payment-plans/templates/plan-button/plan-button.template'

const [p3x] = mockDisplayPlansSingle

const meta: Meta<PlanButtonParams> = {
  parameters: { shadowStyles: AlmaPaymentPlans.styles },
  // An option needs a named listbox, as in the widget. The label is only there for axe.
  // The root class gives it the widget's custom properties.
  render: (args, { globals }) => {
    const intl = createIntl(globals.locale)
    const option = planButtonTemplate(args, intl)
    return html`<div class="root" role="listbox" aria-label="Payment options">${option}</div>`
  },
  args: {
    plan: p3x,
    isCurrent: false,
    monochrome: true,
    onHover: fn(),
    onLeave: fn(),
    onKeyDown: fn(),
    onClick: fn(),
  },
}

export default meta

type Story = StoryObj<PlanButtonParams>

export const Eligible: Story = {}

export const Current: Story = { args: { isCurrent: true } }

export const CurrentNotMonochrome: Story = { args: { isCurrent: true, monochrome: false } }

export const NotEligible: Story = { args: { plan: mockP10XBelowMinDisplayPlan } }

export const CurrentNotEligible: Story = {
  args: { plan: mockP10XBelowMinDisplayPlan, isCurrent: true },
}
