import { screen } from '@testing-library/dom'
import { axe } from 'vitest-axe'

import { renderTemplate } from '@/test/utils/render-template'
import { announcementTemplate } from '@/widgets/payment-plans/templates/announcement/announcement.template'

describe('announcementTemplate', () => {
  it('should not have any accessibility violations', async () => {
    expect(
      await axe(renderTemplate(announcementTemplate({ text: 'Plan sélectionné : 3x' }))),
    ).toHaveNoViolations()
  })

  it('should be an assertive alert region', () => {
    renderTemplate(announcementTemplate({ text: '' }))

    expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive')
  })
})
