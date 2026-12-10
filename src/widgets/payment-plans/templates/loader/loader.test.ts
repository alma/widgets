import { within } from '@testing-library/dom'

import { renderTemplate } from '@/test/utils/render-template'
import { loaderTemplate } from '@/widgets/payment-plans/templates/loader/loader.template'

const renderLoader = (params?: Parameters<typeof loaderTemplate>[0]) => {
  const container = renderTemplate(loaderTemplate(params))
  return { container, loader: within(container).getByTestId('loader') }
}

describe('loaderTemplate', () => {
  it('should render a full line then a short one', () => {
    const { loader } = renderLoader()

    expect(loader.tagName).toBe('DIV')
    expect(loader).toHaveClass('loading-indicator', { exact: true })
    expect([...loader.children].map((line) => [...line.classList])).toEqual([
      ['skeleton-line', 'skeleton-line-height-md'],
      ['skeleton-line', 'skeleton-line-height-sm', 'skeleton-line-width-short'],
    ])
    expect(loader.textContent?.trim()).toBe('')
  })

  it('should render one line when inline', () => {
    const { loader } = renderLoader({ inline: true })

    expect([...loader.children].map((line) => [...line.classList])).toEqual([
      ['skeleton-line', 'skeleton-line-height-md'],
    ])
  })

  it('should add an extra class after its own', () => {
    const { loader } = renderLoader({ className: 'custom-loader' })

    expect([...loader.classList]).toEqual(['loading-indicator', 'custom-loader'])
  })

  it('should not add an empty class', () => {
    expect(renderLoader({ className: '' }).loader).toHaveClass('loading-indicator', { exact: true })
  })
})
