import { within } from '@testing-library/dom'
import { axe } from 'vitest-axe'

import { almaLogoPillTemplate } from '@/shared/templates/alma-logo-pill/alma-logo-pill.template'
import { renderTemplate } from '@/test/utils/render-template'

describe('almaLogoPillTemplate', () => {
  it('should render an image named Alma Logo', async () => {
    const container = renderTemplate(almaLogoPillTemplate({ monochrome: false, size: 'md' }))

    expect(within(container).getByRole('img', { name: 'Alma Logo' })).toBeInTheDocument()
    expect(await axe(container)).toHaveNoViolations()
  })
})
