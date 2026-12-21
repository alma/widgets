import { screen, within } from '@testing-library/dom'
import { axe } from 'vitest-axe'

import { StatusResponse } from '@/domain/api/eligibility.const'
import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { mockCards, mockP2XEligiblePlan, mockP3XEligiblePlanWithFees } from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'
import {
  type ModalContentParams,
  modalContentTemplate,
} from '@/widgets/eligibility-modal/templates/modal-content.template'

const renderContent = (params: Partial<ModalContentParams> = {}) =>
  renderTemplate(
    modalContentTemplate({
      eligiblePlans: [
        mockP2XEligiblePlan as EligibilityPlanToDisplay,
        mockP3XEligiblePlanWithFees as EligibilityPlanToDisplay,
      ],
      status: StatusResponse.SUCCESS,
      currentPlanIndex: 0,
      setCurrentPlanIndex: vi.fn(),
      cards: mockCards,
      onClose: vi.fn(),
      intl: createIntl(Locale.fr),
      ...params,
    }),
  )

describe('modalContentTemplate', () => {
  it.each([StatusResponse.PENDING, StatusResponse.FAILED, StatusResponse.SUCCESS])(
    'should have no axe violation when the status is %s',
    async (status) => {
      const container = renderContent({ status })

      expect(await axe(container)).toHaveNoViolations()
    },
  )

  it('should render the title and an alert, and no status or plan group, when the request failed', () => {
    renderContent({ status: StatusResponse.FAILED, eligiblePlans: [] })

    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('id', 'modal-title')
    expect(screen.getByRole('alert').textContent).toMatch(/^Oups/)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
  })

  it('should announce the no-plan sentence in an alert', async () => {
    const container = renderContent({ eligiblePlans: [], minAmount: 50_00 })

    expect(screen.getByRole('alert').textContent).toMatch(/^Aucun plan ne peut être proposé/)
    expect(await axe(container)).toHaveNoViolations()
  })

  it.each([
    ['while loading', { status: StatusResponse.PENDING, eligiblePlans: [] }],
    ['when the request failed', { status: StatusResponse.FAILED, eligiblePlans: [] }],
    ['when no plan is eligible', { eligiblePlans: [] }],
  ])('should render no skip links %s, as they would lead nowhere', (_, params) => {
    renderContent(params)

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('should give the dialog its description, the subtitle, in every status', () => {
    renderContent({ status: StatusResponse.PENDING, eligiblePlans: [] })

    expect(document.getElementById('modal-subtitle')?.textContent).toMatch(/^Au moment de payer/)
  })

  it('should announce the loading in a polite status', () => {
    renderContent({ status: StatusResponse.PENDING, eligiblePlans: [] })

    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })

  it('should name the plan region and its group of toggle buttons', () => {
    renderContent()

    const region = screen.getByRole('region', { name: 'Options de paiement disponibles' })
    const group = within(region).getByRole('group', { name: 'Options de paiement disponibles' })
    expect(group).toHaveAttribute('id', 'payment-plans')
    expect(
      within(group)
        .getAllByRole('button')
        .map((button) => [button.getAttribute('aria-label'), button.getAttribute('aria-pressed')]),
    ).toEqual([
      ['Option de paiement 2x', 'true'],
      ['Option de paiement 3x', 'false'],
    ])
  })

  it('should name the schedule region once', () => {
    renderContent({ eligiblePlans: [mockP2XEligiblePlan as EligibilityPlanToDisplay] })

    expect(screen.getAllByRole('region', { name: 'Calendrier de paiement' })).toHaveLength(1)
  })

  it('should name the links of the footer by their text', () => {
    renderContent()

    const footer = screen.getByTestId('legal-mentions')
    expect(within(footer).getByRole('link', { name: 'almapay.com' })).toBeInTheDocument()
    expect(within(footer).getByRole('link', { name: 'support@almapay.com' })).toBeInTheDocument()
  })
})
