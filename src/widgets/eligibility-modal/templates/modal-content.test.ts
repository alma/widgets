import { screen, within } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'

import { StatusResponse } from '@/domain/api/eligibility.const'
import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import {
  mockCards,
  mockP1XEligiblePlan,
  mockP2XEligiblePlan,
  mockP3XEligiblePlanWithFees,
} from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'
import {
  type ModalContentParams,
  modalContentTemplate,
} from '@/widgets/eligibility-modal/templates/modal-content.template'

const p1x = mockP1XEligiblePlan as EligibilityPlanToDisplay
const p2x = mockP2XEligiblePlan as EligibilityPlanToDisplay
const p3x = mockP3XEligiblePlanWithFees as EligibilityPlanToDisplay

const renderContent = (params: Partial<ModalContentParams> = {}) =>
  renderTemplate(
    modalContentTemplate({
      eligiblePlans: [p2x, p3x],
      status: StatusResponse.SUCCESS,
      currentPlanIndex: 0,
      setCurrentPlanIndex: vi.fn(),
      onClose: vi.fn(),
      intl: createIntl(Locale.fr),
      ...params,
    }),
  )

// Whether Intl puts U+202F, U+00A0 or a space depends on the ICU version.
const normalize = (text: string | null) => (text ?? '').replace(/[\u202f\u00a0]/g, ' ')

const scheduleRows = () =>
  within(screen.getByTestId('modal-installments-element')).getAllByRole('listitem')

const scrollingContent = (container: HTMLElement) => container.querySelector('.content')

describe('modalContentTemplate', () => {
  it.each([StatusResponse.PENDING, StatusResponse.FAILED, StatusResponse.SUCCESS])(
    'should render the header in the scrolling content when the status is %s',
    (status) => {
      const container = renderContent({ status })

      const title = screen.getByTestId('modal-title-element')
      expect(title).toHaveTextContent('Payez à votre rythme avec Alma')
      expect(scrollingContent(container)).toContainElement(title)
    },
  )

  it('should pass the cards to the header', () => {
    renderContent({ cards: mockCards })

    expect(screen.getByTestId('card-logos')).toBeInTheDocument()
  })

  it('should render the close button and no schedule or footer when the request failed', () => {
    renderContent({ status: StatusResponse.FAILED, eligiblePlans: [] })

    expect(screen.getByTestId('modal-close-button')).toBeInTheDocument()
    expect(screen.queryByTestId('modal-installments-element')).not.toBeInTheDocument()
    expect(screen.queryByTestId('legal-mentions')).not.toBeInTheDocument()
  })

  it('should render a skeleton line for the plans and four for the schedule while loading', () => {
    renderContent({ status: StatusResponse.PENDING, eligiblePlans: [] })

    const skeleton = screen.getByTestId('loader')
    expect(skeleton).toHaveClass('plan-card', { exact: true })
    expect(within(skeleton).getAllByTestId('skeleton-line')).toHaveLength(5)
    expect(screen.queryByTestId('legal-mentions')).not.toBeInTheDocument()
  })

  it.each([
    [
      'with the minimum amount it is given',
      50_00,
      'Aucun plan ne peut être proposé, le montant minimum doit être supérieur à 50,00 €.',
    ],
    [
      'without a minimum amount',
      undefined,
      "Ce produit n'est éligible à aucun plan de financement.",
    ],
  ])('should render the no-plan screen %s when no plan is eligible', (_, minAmount, text) => {
    const container = renderContent({ eligiblePlans: [], minAmount })

    expect(normalize(screen.getByRole('alert').textContent)).toBe(text)
    expect(scrollingContent(container)).toContainElement(
      container.querySelector<HTMLElement>('.no-eligible-plan'),
    )
    expect(container.querySelector('.plan-card')).not.toBeInTheDocument()
    expect(container.querySelector('.legal-footer')).not.toBeInTheDocument()
  })

  it('should render the screen of the failed request, whatever the minimum', () => {
    renderContent({ status: StatusResponse.FAILED, eligiblePlans: [], minAmount: 50_00 })

    expect(screen.getByRole('alert')).toHaveTextContent(
      "Oups, il semblerait que la simulation n'ait pas fonctionné.",
    )
  })

  it('should render the plans and the schedule of the current plan in one card', () => {
    const container = renderContent({ currentPlanIndex: 1 })

    const card = container.querySelector('.plan-card')
    expect(card).toContainElement(
      screen.getByRole('group', { name: 'Options de paiement disponibles' }),
    )
    expect(card).toContainElement(screen.getByTestId('modal-installments-element'))
    expect(scheduleRows()).toHaveLength(3)
  })

  it('should fall back to the first plan when the index is out of range', () => {
    renderContent({ currentPlanIndex: 2 })

    expect(screen.getByRole('button', { name: /2x$/ })).toHaveAttribute('aria-pressed', 'true')
    expect(scheduleRows()).toHaveLength(2)
  })

  it('should set the current plan with the index of the plan clicked', async () => {
    const setCurrentPlanIndex = vi.fn()
    renderContent({ setCurrentPlanIndex })

    await userEvent.click(screen.getByRole('button', { name: /3x$/ }))

    expect(setCurrentPlanIndex).toHaveBeenCalledExactlyOnceWith(1)
  })

  it('should render the legal mentions in a footer after the scrolling content', () => {
    const container = renderContent()

    const footer = container.querySelector('.legal-footer')
    expect(footer).toContainElement(screen.getByTestId('legal-mentions'))
    expect(scrollingContent(container)?.nextElementSibling).toBe(footer)
  })

  it('should render no footer for P1X, which has no legal mentions', () => {
    const container = renderContent({ eligiblePlans: [p1x] })

    expect(container.querySelector('.legal-footer')).not.toBeInTheDocument()
    expect(screen.queryByTestId('legal-mentions')).not.toBeInTheDocument()
  })

  it('should point each skip link at an element that exists', () => {
    renderContent()

    const navigation = screen.getByRole('navigation', { name: 'Navigation rapide' })
    const hrefs = within(navigation)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
    expect(hrefs).toEqual(['#payment-plans', '#payment-schedule'])
    hrefs.forEach((href) => {
      expect(document.getElementById(href?.slice(1) ?? '')).toBeInTheDocument()
    })
  })
})
