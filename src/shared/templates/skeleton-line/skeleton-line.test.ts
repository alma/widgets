import { within } from '@testing-library/dom'

import { skeletonLineTemplate } from '@/shared/templates/skeleton-line/skeleton-line.template'
import { renderTemplate } from '@/test/utils/render-template'

const renderLine = (params?: Parameters<typeof skeletonLineTemplate>[0]) =>
  within(renderTemplate(skeletonLineTemplate(params))).getByTestId('skeleton-line')

describe('skeletonLineTemplate', () => {
  it('should render a medium, full-width line by default', () => {
    expect([...renderLine().classList]).toEqual(['skeleton-line', 'skeleton-line-height-md'])
  })

  it('should render a small line', () => {
    expect(renderLine({ height: 'sm' })).toHaveClass('skeleton-line-height-sm')
  })

  it('should render a short line', () => {
    expect(renderLine({ width: 'short' })).toHaveClass('skeleton-line-width-short')
  })

  it('should add an extra class after its own', () => {
    expect([...renderLine({ className: 'custom-line' }).classList]).toEqual([
      'skeleton-line',
      'custom-line',
      'skeleton-line-height-md',
    ])
  })

  it('should not add an empty class', () => {
    expect(renderLine({ className: '' })).toHaveClass('skeleton-line', { exact: false })
    expect(renderLine({ className: '' }).classList).toHaveLength(2)
  })
})
