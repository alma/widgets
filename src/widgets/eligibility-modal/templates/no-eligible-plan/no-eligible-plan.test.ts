import { screen } from '@testing-library/dom'
import { html } from 'lit'

import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { renderTemplate } from '@/test/utils/render-template'
import {
  type NoEligiblePlanParams,
  noEligiblePlanTemplate,
} from '@/widgets/eligibility-modal/templates/no-eligible-plan/no-eligible-plan.template'

// Whether Intl puts U+202F, U+00A0 or a space depends on the ICU version.
const normalize = (text: string | null) => (text ?? '').replace(/[\u202f\u00a0]/g, ' ')

const renderScreen = (params: Omit<NoEligiblePlanParams, 'intl'> = {}) =>
  renderTemplate(noEligiblePlanTemplate({ ...params, intl: createIntl(Locale.fr) }))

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

  it('should say the simulation failed, whatever the minimum, when the request failed', () => {
    renderScreen({ failed: true, minAmount: 50_00 })

    expect(sentence()).toHaveTextContent(
      "Oups, il semblerait que la simulation n'ait pas fonctionné.",
    )
    expect(sentence().querySelector('strong')).toBeNull()
  })

  it('should put the 130 px red cross above the sentence', () => {
    const container = renderScreen()

    const block = container.firstElementChild
    expect(block).toHaveClass('no-eligible-plan', { exact: true })
    const cross = block?.firstElementChild
    expect(cross).toHaveClass('cross-illustration', { exact: true })
    expect(cross).toHaveAttribute('width', '130')
    expect(cross?.querySelector('stop[stop-color="var(--alma-red)"]')).not.toBeNull()
    expect(cross?.nextElementSibling).toBe(sentence())
  })

  it('should point each gradient and filter reference inside its own cross', () => {
    const container = renderTemplate(
      html`${noEligiblePlanTemplate({ intl: createIntl(Locale.fr) })}
      ${noEligiblePlanTemplate({ intl: createIntl(Locale.fr) })}`,
    )

    const crosses = container.querySelectorAll('svg')
    expect(crosses).toHaveLength(2)
    crosses.forEach((cross) => {
      const references = Array.from(cross.querySelectorAll('[fill], [stroke], [filter]'))
        .flatMap((element) =>
          ['fill', 'stroke', 'filter'].map((name) => element.getAttribute(name)),
        )
        .flatMap((value) => /^url\(#(.+)\)$/.exec(value ?? '')?.[1] ?? [])
      expect(references).toHaveLength(4)
      references.forEach((id) => {
        // Resolves to the first match on the page, like url(#…).
        expect(cross.contains(document.getElementById(id))).toBe(true)
      })
    })
  })
})
