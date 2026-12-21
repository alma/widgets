import { screen, within } from '@testing-library/dom'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { eligiblePlanBuilder } from '@/test/fixtures/plan-builders'
import {
  mockP10XEligiblePlan,
  mockP10XEligiblePlanWithUnequalInstallments,
  mockP1XEligiblePlan,
  mockP2XEligiblePlan,
  mockP4XEligiblePlanWithFees,
  mockPayLaterOneMonthEligiblePlan,
} from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'
import { scheduleTemplate } from '@/widgets/eligibility-modal/templates/schedule/schedule.template'

const baseEligiblePlan = eligiblePlanBuilder().withPurchaseAmount(45000)

const renderSchedule = (currentPlan: EligibilityPlanToDisplay, id?: string) =>
  renderTemplate(scheduleTemplate({ currentPlan, id, intl: createIntl(Locale.fr) }))

// Whether Intl puts U+202F, U+00A0 or a space depends on the ICU version.
const normalize = (text: string | null) => (text ?? '').replace(/[\u202f\u00a0]/g, ' ')

// The date and the amount of each row.
const rowTexts = () =>
  within(screen.getByTestId('modal-installments-element'))
    .getAllByRole('listitem')
    .map((row) =>
      Array.from(row.firstElementChild?.children ?? [], (cell) => normalize(cell.textContent)),
    )

describe('scheduleTemplate', () => {
  it('should render one row per installment', () => {
    renderSchedule(mockP4XEligiblePlanWithFees)

    const rows = within(screen.getByTestId('modal-installments-element')).getAllByRole('listitem')
    expect(rows.map((row) => row.firstElementChild?.getAttribute('data-testid'))).toEqual([
      'installment-0',
      'installment-1',
      'installment-2',
      'installment-3',
    ])
  })

  it.each([
    [
      '4x plan with fees',
      mockP4XEligiblePlanWithFees,
      [
        ["Aujourd'hui", '123,12 €'],
        ['1 janvier 2022', '112,50 €'],
        ['1 février 2022', '112,50 €'],
        ['1 mars 2022', '112,50 €'],
      ],
    ],
  ])('should list the date and amount of each installment of the %s', (_name, plan, rows) => {
    renderSchedule(plan)

    expect(rowTexts()).toEqual(rows)
  })

  it.each([
    [
      '10x plan',
      mockP10XEligiblePlan,
      [
        ["Aujourd'hui", '47,77 €'],
        ['1 janvier 2022', '47,72 €'],
        ['+ 7 échéances de 47,72 €'],
        ['1 septembre 2022', '47,72 €'],
      ],
    ],
    [
      '10x plan whose middle installments differ',
      mockP10XEligiblePlanWithUnequalInstallments,
      [
        ["Aujourd'hui", '47,77 €'],
        ['1 janvier 2022', '47,72 €'],
        ['+ 7 échéances'],
        ['1 septembre 2022', '47,72 €'],
      ],
    ],
    [
      '5x plan',
      baseEligiblePlan.withInstallmentsCount(5),
      [
        ["Aujourd'hui", '90,00 €'],
        ['1 janvier 2022', '90,00 €'],
        ['+ 2 échéances de 90,00 €'],
        ['1 avril 2022', '90,00 €'],
      ],
    ],
  ])(
    'should list the first two and the last installments of the %s, and one row for the others',
    (_name, plan, rows) => {
      renderSchedule(plan)

      expect(rowTexts()).toEqual(rows)
    },
  )

  it('should keep the index of the last installment in its test ID', () => {
    renderSchedule(mockP10XEligiblePlan)

    const rows = within(screen.getByTestId('modal-installments-element')).getAllByRole('listitem')
    expect(rows.map((row) => row.firstElementChild?.getAttribute('data-testid'))).toEqual([
      'installment-0',
      'installment-1',
      'more-installments',
      'installment-9',
    ])
  })

  it('should put the region, title and description IDs on divs', () => {
    renderSchedule(mockP2XEligiblePlan, 'payment-schedule')

    const ids = ['payment-schedule', 'payment-schedule-title', 'payment-schedule-description']
    expect(ids.map((id) => document.getElementById(id)?.localName)).toEqual(['div', 'div', 'div'])
  })

  it('should render the warning after the total for a Pay Later plan, and no legal mentions', () => {
    const container = renderSchedule(mockPayLaterOneMonthEligiblePlan)

    const summary = container.querySelector('.summary')
    expect(summary?.lastElementChild).toHaveTextContent(
      "Attention ! Un crédit coûte de l'argent et doit être remboursé.",
    )
    expect(summary?.firstElementChild).toBe(screen.getByTestId('modal-summary'))
    expect(screen.queryByTestId('legal-mentions')).not.toBeInTheDocument()
  })

  it('should render the warning after the total for a plan requiring legal disclosure, and no legal mentions', () => {
    const container = renderSchedule(mockP2XEligiblePlan)

    const summary = container.querySelector('.summary')
    expect(summary?.lastElementChild).toHaveTextContent(
      "Attention ! Un crédit coûte de l'argent et doit être remboursé.",
    )
    expect(summary?.firstElementChild).toBe(screen.getByTestId('modal-summary'))
    expect(screen.queryByTestId('legal-mentions')).not.toBeInTheDocument()
  })

  it('should not render the warning message for a non-deferred P1X plan', () => {
    renderSchedule(mockP1XEligiblePlan)

    expect(screen.getByTestId('modal-installments-element')).toBeInTheDocument()
    expect(
      screen.queryByText("Attention ! Un crédit coûte de l'argent et doit être remboursé."),
    ).not.toBeInTheDocument()
    expect(screen.queryByTestId('legal-mentions')).not.toBeInTheDocument()
  })

  it('should render only the total for an unmapped country', () => {
    const container = renderSchedule(mockP2XEligiblePlan.withCountry('ZZ'))

    const summary = container.querySelector('.summary')
    expect(summary?.children).toHaveLength(1)
    expect(summary?.firstElementChild).toBe(screen.getByTestId('modal-summary'))
  })
})
