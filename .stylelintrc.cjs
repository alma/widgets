module.exports = {
  extends: ['stylelint-config-standard'],
  plugins: ['stylelint-a11y'],
  rules: {
    'a11y/content-property-no-static-value': true,
    'a11y/font-size-is-readable': true,
    'a11y/media-prefers-reduced-motion': true,
    'a11y/no-display-none': true,
    'a11y/no-obsolete-attribute': true,
    'a11y/no-obsolete-element': true,
    'a11y/no-outline-none': true,
    'a11y/no-spread-text': true,
    'a11y/no-text-align-justify': true,
    'a11y/selector-pseudo-class-focus': true,
    'selector-class-pattern': null,
    // An !important rule wins over every later rule of ours, so no state or variant can change it.
    'declaration-no-important': true,
    // Low, even weights let a state or a variant override a rule of ours.
    'selector-max-specificity': '0,3,0',
    // Bans bare type selectors such as `p`.
    'selector-max-type': [0, { ignore: ['descendant', 'child', 'compounded', 'next-sibling'] }],
    // Cascade layers and :where() change override order. A page rule on the host wins over :host.
    'at-rule-disallowed-list': ['layer'],
    'selector-pseudo-class-disallowed-list': ['where', 'host', 'host-context'],
    'selector-pseudo-element-disallowed-list': ['part', 'slotted'],
    // The --alma- prefix keeps our names apart from the page's.
    'custom-property-pattern': '^alma-',
    // rem reads the font size of the page's <html> through the shadow boundary.
    'unit-disallowed-list': ['rem'],
    // Stylelint 13 predates the dynamic viewport units.
    'unit-no-unknown': [true, { ignoreUnits: ['dvh'] }],
  },
  ignoreFiles: [
    '**/*.js',
    '**/*.jsx',
    '**/*.ts',
    '**/*.tsx',
    'node_modules/**',
    'build/**',
    'dist/**',
    // Hostile page CSS for the tests and Storybook, which breaks these rules on purpose.
    'src/test/fixtures/hostile-page.css',
  ],
}
