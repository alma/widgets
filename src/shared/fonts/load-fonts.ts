const FONTS_URL = 'https://cdn.almapay.com/fonts'

const woff2AndWoff = (file: string): string =>
  `url('${FONTS_URL}/${file}.woff2') format('woff2'), url('${FONTS_URL}/${file}.woff') format('woff')`

const FONT_FAMILIES = [
  {
    family: 'Venn',
    faces: [
      { weight: '400', source: woff2AndWoff('Venn/Venn-Regular') },
      { weight: '700', source: woff2AndWoff('Venn/Venn-Bold') },
    ],
  },
  {
    family: 'Argent',
    faces: [{ weight: '600', source: woff2AndWoff('Argent/ArgentCF-DemiBold') }],
  },
  {
    // Our own name, shared with InPage, so a merchant's Inter never mixes with ours.
    family: 'Alma Inter',
    // The latin subset covers every locale of the widget.
    faces: [
      {
        weight: '400 700',
        source: `url('${FONTS_URL}/Inter/InterVariable-latin.woff2') format('woff2')`,
      },
    ],
  },
]

const hasFamily = (fonts: FontFaceSet, family: string): boolean =>
  [...fonts].some((face) => face.family.replace(/["']/g, '') === family)

// A shadow root ignores @font-face, so the faces go to the document's font set.
// Another bundle or main.css may have added a family already: adding it twice
// downloads the files twice.
export const loadFonts = (): void => {
  if (typeof FontFace === 'undefined' || !document.fonts) {
    return
  }
  for (const { family, faces } of FONT_FAMILIES) {
    if (hasFamily(document.fonts, family)) {
      continue
    }
    for (const { weight, source } of faces) {
      document.fonts.add(new FontFace(family, source, { weight, style: 'normal', display: 'swap' }))
    }
  }
}
