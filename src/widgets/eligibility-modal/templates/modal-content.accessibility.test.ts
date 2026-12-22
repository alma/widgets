import { screen, within } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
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

  it.each([
    ['while loading', { status: StatusResponse.PENDING, eligiblePlans: [] }],
    ['when the request failed', { status: StatusResponse.FAILED, eligiblePlans: [] }],
    ['when no plan is eligible', { eligiblePlans: [] }],
  ])('should render no skip links %s, as they would lead nowhere', (_, params) => {
    renderContent(params)

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('should name the plan region and its group of toggle buttons', () => {
    renderContent()

    const region = screen.getByRole('region', { name: 'Options de paiement disponibles' })
    const group = within(region).getByRole('group', { name: 'Options de paiement disponibles' })
    expect(
      within(group)
        .getAllByRole('button')
        .map((button) => [button.getAttribute('aria-label'), button.getAttribute('aria-pressed')]),
    ).toEqual([
      ['Option de paiement 2x', 'true'],
      ['Option de paiement 3x', 'false'],
    ])
  })

  it.each([
    ['Aller aux options de paiement', 'Options de paiement disponibles'],
    ['Aller au calendrier de paiement', 'Calendrier de paiement'],
  ])('should move the focus from the skip link "%s" to its region', async (link, region) => {
    renderContent()

    await userEvent.click(screen.getByRole('link', { name: link }))

    expect(screen.getByRole('region', { name: region })).toHaveFocus()
  })
})
