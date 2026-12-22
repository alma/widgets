import { screen } from '@testing-library/dom'

import type { PaymentPlan } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import {
  mockP10XEligiblePlan,
  mockP10XEligiblePlanWithUnequalInstallments,
} from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'
import { moreInstallmentsTemplate } from '@/widgets/eligibility-modal/templates/schedule/more-installments/more-installments.template'

// Whether Intl puts U+202F, U+00A0 or a space depends on the ICU version.
const normalize = (text: string | null) => (text ?? '').replace(/[\u202f\u00a0]/g, ' ')

const renderRow = (installments: PaymentPlan[]) =>
  renderTemplate(moreInstallmentsTemplate({ installments, intl: createIntl(Locale.fr) }))

const row = () => screen.getByTestId('more-installments')

describe('moreInstallmentsTemplate', () => {
  it('should give the count in bold, then the amount the installments share', () => {
    renderRow(mockP10XEligiblePlan.payment_plan.slice(2, 9))

    expect(normalize(row().textContent).trim()).toBe('+ 7 échéances de 47,72 €')
    expect(row().querySelector('strong')).toHaveTextContent('+ 7 échéances')
  })

  it('should give only the count when the amounts differ', () => {
    renderRow(mockP10XEligiblePlanWithUnequalInstallments.payment_plan.slice(2, 9))

    expect(normalize(row().textContent).trim()).toBe('+ 7 échéances')
    expect(row().querySelector('strong')).toHaveTextContent('+ 7 échéances')
  })

  it('should count the installments it is given', () => {
    renderRow(mockP10XEligiblePlan.payment_plan.slice(2, 4))

    expect(normalize(row().textContent).trim()).toBe('+ 2 échéances de 47,72 €')
  })

  it('should wrap the text in one span, which keeps the space after the bold part', () => {
    renderRow(mockP10XEligiblePlan.payment_plan.slice(2, 9))

    expect(row()).toHaveClass('more-installments', { exact: true })
    expect(row().children).toHaveLength(1)
    expect(row().firstElementChild?.localName).toBe('span')
  })
})
