import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

/**
 * Script-tag build: one self-contained file (a11yw.js) with no runtime imports, so it works on
 * any site and under `script-src 'self'` with an SRI hash. Plain ASCII, because an old page in another
 * encoding would garble the Hindi texts. esbuild leaves regular expressions alone, so they are done here.
 */
const ascii = {
  name: 'ascii',
  renderChunk: (code: string) => ({
    code: code.replace(
      /[\u0080-\uffff]/g,
      (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`,
    ),
    map: null,
  }),
};

export default defineConfig({
  plugins: [ascii],
  define: { __A11YW_VERSION__: JSON.stringify(pkg.version) },
  // Class fields as they are (Chrome 72, Firefox 69, Safari 14.1). Rewritten ones need helper functions,
  // which end up outside the wrapper, as global variables of the host page.
  esbuild: { charset: 'ascii', supported: { 'class-field': true, 'class-static-field': true } },
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    target: 'es2020',
    sourcemap: true,
    lib: {
      entry: 'src/auto.ts',
      formats: ['iife'],
      name: 'A11yWidgetBundle',
      fileName: () => 'a11yw.js',
    },
    rollupOptions: {
      output: { inlineDynamicImports: true },
    },
  },
});
