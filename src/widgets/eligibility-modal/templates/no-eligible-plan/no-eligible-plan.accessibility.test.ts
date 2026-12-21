import { screen } from '@testing-library/dom'
import { axe } from 'vitest-axe'

import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { renderTemplate } from '@/test/utils/render-template'
import {
  type NoEligiblePlanParams,
  noEligiblePlanTemplate,
} from '@/widgets/eligibility-modal/templates/no-eligible-plan/no-eligible-plan.template'

const renderScreen = (params: Omit<NoEligiblePlanParams, 'intl'>) =>
  renderTemplate(noEligiblePlanTemplate({ ...params, intl: createIntl(Locale.fr) }))

describe('noEligiblePlanTemplate', () => {
  it.each([
    ['a minimum amount', { minAmount: 50_00 }],
    ['no plan', {}],
    ['a failed request', { failed: true }],
  ])('should have no axe violation with %s', async (_, params) => {
    const container = renderScreen(params)

    expect(await axe(container)).toHaveNoViolations()
  })

  it('should announce the sentence alone, without the cross', () => {
    const container = renderScreen({})

    expect(screen.getByRole('alert').localName).toBe('p')
    const cross = container.querySelector('svg')
    expect(cross).toHaveAttribute('aria-hidden', 'true')
    expect(cross).toHaveAttribute('focusable', 'false')
  })
})
