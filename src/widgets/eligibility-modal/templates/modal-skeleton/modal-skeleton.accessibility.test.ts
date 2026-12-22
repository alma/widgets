import { screen } from '@testing-library/dom'
import { axe } from 'vitest-axe'

import { renderTemplate } from '@/test/utils/render-template'
import { modalSkeletonTemplate } from '@/widgets/eligibility-modal/templates/modal-skeleton/modal-skeleton.template'

describe('modalSkeletonTemplate', () => {
  it('should have no axe violation', async () => {
    const container = renderTemplate(modalSkeletonTemplate())

    expect(await axe(container)).toHaveNoViolations()
  })

  it('should announce the loading in a polite status', () => {
    renderTemplate(modalSkeletonTemplate())

    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })
})
