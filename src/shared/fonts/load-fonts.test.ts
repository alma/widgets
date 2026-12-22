import { loadFonts } from '@/shared/fonts/load-fonts'

class FakeFontFace {
  constructor(
    readonly family: string,
    readonly source: string,
    readonly descriptors: FontFaceDescriptors,
  ) {}
}

const stubFontSet = (faces: { family: string }[] = []) => {
  const set = new Set(faces)
  Object.defineProperty(document, 'fonts', { configurable: true, value: set })
  return set
}

const families = (fonts: Set<{ family: string }>) => [...fonts].map(({ family }) => family)

describe('loadFonts', () => {
  beforeEach(() => {
    vi.stubGlobal('FontFace', FakeFontFace)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    Reflect.deleteProperty(document, 'fonts')
  })

  it('should add Venn regular and bold, Alma Argent demibold and its italic, and Alma Inter as woff2 from the Alma CDN', () => {
    const fonts = stubFontSet()

    loadFonts()

    expect([...fonts]).toEqual([
      {
        family: 'Venn',
        source: "url('https://cdn.almapay.com/fonts/Venn/Venn-Regular.woff2') format('woff2')",
        descriptors: { weight: '400', style: 'normal', display: 'swap' },
      },
      {
        family: 'Venn',
        source: "url('https://cdn.almapay.com/fonts/Venn/Venn-Bold.woff2') format('woff2')",
        descriptors: { weight: '700', style: 'normal', display: 'swap' },
      },
      {
        family: 'Alma Argent',
        source:
          "url('https://cdn.almapay.com/fonts/Argent/ArgentCF-DemiBold.woff2') format('woff2')",
        descriptors: { weight: '600', style: 'normal', display: 'swap' },
      },
      {
        family: 'Alma Argent',
        source:
          "url('https://cdn.almapay.com/fonts/Argent/ArgentCF-DemiBoldItalic.woff2') format('woff2')",
        descriptors: { weight: '600', style: 'italic', display: 'swap' },
      },
      {
        family: 'Alma Inter',
        source:
          "url('https://cdn.almapay.com/fonts/Inter/InterVariable-latin.woff2') format('woff2')",
        descriptors: { weight: '400 700', style: 'normal', display: 'swap' },
      },
    ])
  })

  it('should add the faces once when it runs twice', () => {
    const fonts = stubFontSet()

    loadFonts()
    loadFonts()

    expect(fonts.size).toBe(5)
  })

  it.each([
    ['Venn', ['Venn', 'Alma Argent', 'Alma Argent', 'Alma Inter']],
    ['"Venn"', ['"Venn"', 'Alma Argent', 'Alma Argent', 'Alma Inter']],
    ['Alma Argent', ['Alma Argent', 'Venn', 'Venn', 'Alma Inter']],
    ['"Alma Inter"', ['"Alma Inter"', 'Venn', 'Venn', 'Alma Argent', 'Alma Argent']],
  ])('should skip only the family that the page already has as %s', (family, expected) => {
    const fonts = stubFontSet([{ family }])

    loadFonts()

    expect(families(fonts)).toEqual(expected)
  })

  it('should still add Alma Argent when the page has its own Argent', () => {
    const fonts = stubFontSet([{ family: 'Argent' }])

    loadFonts()

    expect(families(fonts)).toEqual([
      'Argent',
      'Venn',
      'Venn',
      'Alma Argent',
      'Alma Argent',
      'Alma Inter',
    ])
  })

  it('should still add Alma Inter when the page has its own Inter', () => {
    const fonts = stubFontSet([{ family: 'Inter' }])

    loadFonts()

    expect(families(fonts)).toEqual([
      'Inter',
      'Venn',
      'Venn',
      'Alma Argent',
      'Alma Argent',
      'Alma Inter',
    ])
  })

  it('should do nothing where FontFace does not exist', () => {
    vi.unstubAllGlobals()
    const fonts = stubFontSet()

    expect(() => loadFonts()).not.toThrow()
    expect(fonts.size).toBe(0)
  })
})
