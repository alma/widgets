import { screen } from '@testing-library/dom'
import { axe } from 'vitest-axe'

import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { mockP10XEligiblePlan } from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'
import { moreInstallmentsTemplate } from '@/widgets/eligibility-modal/templates/schedule/more-installments/more-installments.template'

const renderRow = () =>
  renderTemplate(
    moreInstallmentsTemplate({
      installments: mockP10XEligiblePlan.payment_plan.slice(2, 9),
      intl: createIntl(Locale.fr),
    }),
  )

describe('moreInstallmentsTemplate', () => {
  it('should have no axe violation', async () => {
    const container = renderRow()

    expect(await axe(container)).toHaveNoViolations()
  })

  // The row only sums up the hidden installments: it doesn't open.
  it('should be plain text that takes no focus', () => {
    renderRow()

    const row = screen.getByTestId('more-installments')
    expect(row).not.toHaveAttribute('role')
    expect(row).not.toHaveAttribute('tabindex')
    expect(row.querySelector('a, button, [tabindex]')).toBeNull()
  })
})
