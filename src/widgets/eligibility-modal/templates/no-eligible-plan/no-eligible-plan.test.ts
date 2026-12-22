import { screen } from '@testing-library/dom'

import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { renderTemplate } from '@/test/utils/render-template'
import {
  type NoEligiblePlanReason,
  noEligiblePlanTemplate,
} from '@/widgets/eligibility-modal/templates/no-eligible-plan/no-eligible-plan.template'

// Whether Intl puts U+202F, U+00A0 or a space depends on the ICU version.
const normalize = (text: string | null) => (text ?? '').replace(/[\u202f\u00a0]/g, ' ')

const renderScreen = (reason: NoEligiblePlanReason = {}) =>
  renderTemplate(noEligiblePlanTemplate({ reason, intl: createIntl(Locale.fr) }))

const sentence = () => screen.getByRole('alert')

describe('noEligiblePlanTemplate', () => {
  it('should give the minimum amount, in bold with the words before it', () => {
    renderScreen({ minAmount: 50_00 })

    expect(normalize(sentence().textContent)).toBe(
      'Aucun plan ne peut être proposé, le montant minimum doit être supérieur à 50,00 €.',
    )
    expect(normalize(sentence().querySelector('strong')?.textContent ?? null)).toBe(
      'supérieur à 50,00 €',
    )
  })

  it('should say no plan fits when there is no minimum to give', () => {
    renderScreen()

    expect(sentence()).toHaveTextContent("Ce produit n'est éligible à aucun plan de financement.")
    expect(sentence().querySelector('strong')).toHaveTextContent('aucun plan de financement')
  })

  it('should say the simulation failed when the request failed', () => {
    renderScreen({ failed: true })

    expect(sentence()).toHaveTextContent(
      "Oups, il semblerait que la simulation n'ait pas fonctionné.",
    )
    expect(sentence().querySelector('strong')).toBeNull()
  })

  it('should put the orange cross above the sentence', () => {
    const container = renderScreen()

    const block = container.firstElementChild
    expect(block).toHaveClass('no-eligible-plan', { exact: true })
    const cross = block?.firstElementChild
    expect(cross).toHaveClass('no-eligible-plan-icon', { exact: true })
    expect(cross).toHaveAttribute('width', '80')
    expect(cross?.querySelector('path[fill="var(--alma-icon-alma)"]')).not.toBeNull()
    expect(cross?.nextElementSibling).toBe(sentence())
  })
})
