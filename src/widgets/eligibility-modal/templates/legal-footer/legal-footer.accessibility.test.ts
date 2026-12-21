import { screen } from '@testing-library/dom'
import { axe } from 'vitest-axe'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import {
  mockP10XEligiblePlan,
  mockP2XEligiblePlan,
  mockPayLaterOneMonthEligiblePlan,
} from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'
import { legalFooterTemplate } from '@/widgets/eligibility-modal/templates/legal-footer/legal-footer.template'

const renderFooter = (currentPlan: EligibilityPlanToDisplay) =>
  renderTemplate(legalFooterTemplate({ currentPlan, intl: createIntl(Locale.fr) }))

describe('legalFooterTemplate', () => {
  it.each([
    ['a 2x plan', mockP2XEligiblePlan],
    ['a credit plan', mockP10XEligiblePlan],
    ['a Pay Later plan', mockPayLaterOneMonthEligiblePlan],
  ])('should have no axe violation with %s', async (_, plan) => {
    const container = renderFooter(plan)

    expect(await axe(container)).toHaveNoViolations()
  })

  it('should name the links by their text', () => {
    renderFooter(mockP2XEligiblePlan)

    expect(screen.getByRole('link', { name: 'almapay.com' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'support@almapay.com' })).toBeInTheDocument()
  })
})
