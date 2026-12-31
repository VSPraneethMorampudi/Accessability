import { defineConfig } from 'vite';

/** Two head scripts from the same source: a11yw-loader.js, and accessibility.js with `--mode start`. */
export default defineConfig(({ mode }) => {
  const start = mode === 'start';
  return {
    // Class fields as they are: see packages/widget/vite.iife.config.ts.
    esbuild: {
      charset: 'ascii' as const,
      supported: { 'class-field': true, 'class-static-field': true },
    },
    build: {
      outDir: '../widget/dist',
      emptyOutDir: false,
      target: 'es2020',
      minify: 'esbuild' as const,
      lib: {
        entry: start ? 'src/start.ts' : 'src/loader.ts',
        formats: ['iife' as const],
        name: 'A11yWidgetLoader',
        fileName: () => (start ? 'accessibility.js' : 'a11yw-loader.js'),
      },
    },
  };
});
