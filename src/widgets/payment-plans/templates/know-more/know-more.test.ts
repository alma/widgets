import { fireEvent } from '@testing-library/dom'

import { createIntl } from '@/shared/i18n/create-intl'
import { renderTemplate } from '@/test/utils/render-template'
import {
  type KnowMoreParams,
  knowMoreTemplate,
} from '@/widgets/payment-plans/templates/know-more/know-more.template'

const renderLink = (overrides: Partial<KnowMoreParams> = {}) => {
  const container = renderTemplate(
    knowMoreTemplate(
      { describedBy: 'info', onOpenModal: () => {}, ...overrides },
      createIntl('fr'),
    ),
  )
  return container.querySelector<HTMLButtonElement>('.know-more') as HTMLButtonElement
}

describe('knowMoreTemplate', () => {
  it('should read En savoir plus, with no whitespace around it', () => {
    expect(renderLink().textContent).toBe('En savoir plus')
  })

  it('should call onOpenModal on a click', () => {
    const onOpenModal = vi.fn()

    fireEvent.click(renderLink({ onOpenModal }))

    expect(onOpenModal).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent))
  })

  // The CSS keeps a monochrome link neutral on hover and keyboard focus.
  it.each([
    [true, true],
    [false, false],
    [undefined, false],
  ])('should mark the link monochrome when monochrome is %s', (monochrome, marked) => {
    expect(renderLink({ monochrome }).classList.contains('monochrome')).toBe(marked)
  })
})
