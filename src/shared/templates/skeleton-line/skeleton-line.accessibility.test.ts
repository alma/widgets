import { axe } from 'vitest-axe'

import { skeletonLineTemplate } from '@/shared/templates/skeleton-line/skeleton-line.template'
import { renderTemplate } from '@/test/utils/render-template'

describe('skeletonLineTemplate', () => {
  it('should not add a role, an aria attribute or a tabindex', async () => {
    const container = renderTemplate(skeletonLineTemplate())
    const line = container.querySelector('[data-testid="skeleton-line"]')

    expect(line?.getAttributeNames().sort()).toEqual(['class', 'data-testid'])
    expect(await axe(container)).toHaveNoViolations()
  })
})
