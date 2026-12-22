import { screen } from '@testing-library/dom'

import { renderTemplate } from '@/test/utils/render-template'
import { modalSkeletonTemplate } from '@/widgets/eligibility-modal/templates/modal-skeleton/modal-skeleton.template'

describe('modalSkeletonTemplate', () => {
  it('should render a tall line for the plans, then a short line per schedule row', () => {
    const container = renderTemplate(modalSkeletonTemplate())

    const card = screen.getByTestId('loader')
    expect(card).toHaveClass('plan-card', { exact: true })
    expect([...card.children].map((child) => child.className)).toEqual([
      'skeleton-plans',
      'skeleton-row',
      'skeleton-row',
      'skeleton-row',
      'skeleton-row',
    ])
    expect(container.querySelector('.skeleton-plans .skeleton-line')).toHaveClass(
      'skeleton-line-height-md',
    )
    container.querySelectorAll('.skeleton-row .skeleton-line').forEach((line) => {
      expect(line).toHaveClass('skeleton-line-height-sm')
    })
  })
})
