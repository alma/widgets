const FONTS_URL = 'https://cdn.almapay.com/fonts'

// Every browser the widget supports reads woff2.
const getWoff2FontSource = (file: string): string =>
  `url('${FONTS_URL}/${file}.woff2') format('woff2')`

const FONT_FAMILIES = [
  {
    family: 'Venn',
    faces: [
      { weight: '400', source: getWoff2FontSource('Venn/Venn-Regular') },
      { weight: '700', source: getWoff2FontSource('Venn/Venn-Bold') },
    ],
  },
  {
    // Our own name, so a merchant's Argent never mixes with ours.
    family: 'Alma Argent',
    faces: [
      { weight: '600', source: getWoff2FontSource('Argent/ArgentCF-DemiBold') },
      {
        weight: '600',
        style: 'italic',
        source: getWoff2FontSource('Argent/ArgentCF-DemiBoldItalic'),
      },
    ],
  },
  {
    // Our own name, shared with InPage, so a merchant's Inter never mixes with ours.
    family: 'Alma Inter',
    // The latin subset covers every locale of the widget.
    faces: [{ weight: '400 700', source: getWoff2FontSource('Inter/InterVariable-latin') }],
  },
]

const hasFamily = (fonts: FontFaceSet, family: string): boolean =>
  [...fonts].some((face) => face.family.replace(/["']/g, '') === family)

// A shadow root ignores @font-face, so the faces go to the document's font set.
// Another bundle, or its stylesheet, may have added a family already:
// adding it twice downloads the files twice.
export const loadFonts = (): void => {
  if (typeof FontFace === 'undefined' || !document.fonts) {
    return
  }
  for (const { family, faces } of FONT_FAMILIES) {
    if (hasFamily(document.fonts, family)) {
      continue
    }
    for (const { weight, style = 'normal', source } of faces) {
      document.fonts.add(new FontFace(family, source, { weight, style, display: 'swap' }))
    }
  }
}
