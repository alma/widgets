import { almaLogoPillTemplate } from '@/shared/templates/alma-logo-pill/alma-logo-pill.template'
import { renderTemplate } from '@/test/utils/render-template'

describe('almaLogoPillTemplate', () => {
  it.each([
    { size: 'sm', width: '44', height: '22' },
    { size: 'md', width: '60', height: '30' },
    { size: 'lg', width: '68', height: '34' },
  ] as const)('should render the $size pill at $width × $height', ({ size, width, height }) => {
    const container = renderTemplate(almaLogoPillTemplate({ monochrome: false, size }))

    const svg = container.querySelector('svg')
    expect(svg?.getAttribute('width')).toBe(width)
    expect(svg?.getAttribute('height')).toBe(height)
    expect(svg?.getAttribute('viewBox')).toBe('0 0 60 30')
  })

  it.each([
    { monochrome: false, background: 'var(--alma-icon-alma)' },
    { monochrome: true, background: 'var(--alma-surface-black)' },
  ])(
    'should fill the pill with $background when monochrome is $monochrome',
    ({ monochrome, background }) => {
      const container = renderTemplate(almaLogoPillTemplate({ monochrome, size: 'md' }))

      expect(container.querySelector('rect')?.getAttribute('fill')).toBe(background)
      expect(container.querySelector('path')?.getAttribute('fill')).toBe(
        'var(--alma-icon-inverted)',
      )
    },
  )

  it('should set the test ID when given one', () => {
    const container = renderTemplate(
      almaLogoPillTemplate({ monochrome: true, size: 'md', testId: 'Alma-Logo' }),
    )

    expect(container.querySelector('svg')?.dataset.testid).toBe('Alma-Logo')
  })

  it('should set no test ID by default', () => {
    const container = renderTemplate(almaLogoPillTemplate({ monochrome: true, size: 'md' }))

    expect(container.querySelector('svg')?.hasAttribute('data-testid')).toBe(false)
  })
})
