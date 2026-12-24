import { dirname, relative, resolve } from 'node:path'

import { defineConfig, type Plugin } from 'vite'
import dts from 'vite-plugin-dts'

import { alias, define, src } from './scripts/vite-config-utils'
import { icuCatalogues } from './scripts/vite-plugin-icu'

const typesDir = resolve(__dirname, 'dist/types')

// Rolls every declaration into the one file that package.json names.
// Only a one-off library build needs it: not watch mode, and not Storybook, which turns lib off.
const declarations = (): Plugin => ({
  ...dts({
    tsconfigPath: 'tsconfig.app.json',
    entryRoot: 'src',
    outDir: typesDir,
    rollupTypes: true,
    // vite-plugin-dts resolves @/ in named imports only, not in `import * as` or `import()` types.
    beforeWriteFile: (filePath, content) => ({
      filePath,
      content: content.replace(
        /(\bfrom\s*|\bimport\s*\(?\s*)(['"])@\/([^'"]+)\2/g,
        (_, keyword: string, quote: string, path: string) => {
          const target = relative(dirname(filePath), resolve(typesDir, path))
          return `${keyword}${quote}${target.startsWith('.') ? target : `./${target}`}${quote}`
        },
      ),
    }),
  }),
  apply: (config, { command }) =>
    command === 'build' && !config.build?.watch && !!config.build?.lib,
})

export default defineConfig({
  // dist/ lands next to this file, whatever the current directory.
  root: __dirname,
  resolve: { alias },
  define,
  build: {
    // ES2019 so webpack 4 parses widgets.js. No polyfills, and no check covers DOM methods.
    target: 'es2019',
    outDir: 'dist',
    sourcemap: true,
    lib: {
      entry: src('index.ts'),
      name: 'Alma',
      formats: ['umd', 'es'],
      fileName: (format) => (format === 'es' ? 'widgets.js' : `widgets.${format}.js`),
    },
    rollupOptions: {
      output: {
        // Reuse an existing window.Alma, so Alma.InPage survives any load order.
        extend: true,
      },
    },
  },
  plugins: [icuCatalogues(), declarations()],
})
