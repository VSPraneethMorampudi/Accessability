import dts from 'rollup-plugin-dts';

/**
 * Bundles the public type declarations into one file, inlining the private workspace packages
 * (@a11yw/core etc. are never published on their own), so npm consumers get self-contained types.
 */
export default {
  input: 'src/index.ts',
  output: { file: 'dist/esm/index.d.ts', format: 'es' },
  plugins: [
    dts({
      respectExternal: true,
      compilerOptions: {
        baseUrl: '.',
        declarationMap: false,
        paths: {
          '@a11yw/core': ['../core/src/index.ts'],
          '@a11yw/features': ['../features/src/index.ts'],
          '@a11yw/locales': ['../locales/src/index.ts'],
          '@a11yw/ui': ['../ui/src/index.ts'],
        },
      },
    }),
  ],
};
