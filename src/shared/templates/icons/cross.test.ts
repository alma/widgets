import { crossTemplate } from '@/shared/templates/icons/cross.template'
import { renderTemplate } from '@/test/utils/render-template'

describe('crossTemplate', () => {
  it('should draw the cross in the colour of the icons', () => {
    const container = renderTemplate(crossTemplate())

    expect(container.querySelector('path')).toHaveAttribute('fill', 'var(--alma-icon-default)')
  })
})
