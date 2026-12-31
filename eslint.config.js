// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

/**
 * Security rules are part of the build contract (a written threat model is still to come; see SECURITY.md):
 * no eval, no string-to-code, and no HTML string sinks anywhere in shipped code.
 * Keeping these as lint errors is what lets the widget run under Trusted Types.
 */
const securityRules = {
  'no-eval': 'error',
  'no-implied-eval': 'error',
  'no-new-func': 'error',
  'no-script-url': 'error',
  'no-restricted-properties': [
    'error',
    {
      property: 'innerHTML',
      message: 'HTML string sinks break Trusted Types. Build DOM with h().',
    },
    { property: 'outerHTML', message: 'HTML string sinks break Trusted Types.' },
    { property: 'insertAdjacentHTML', message: 'HTML string sinks break Trusted Types.' },
    { object: 'document', property: 'write', message: 'document.write is not allowed.' },
  ],
};

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      'accessibility-widget/**', // built from packages/, see scripts/drop-in.mjs
      '**/node_modules/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      'packages/angular/**',
      'packages/wordpress/**',
      'packages/drupal/**',
      'packages/shopify/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      ...securityRules,
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['**/test/**', 'e2e/**'],
    rules: {
      'no-restricted-properties': 'off',
      'no-script-url': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
);
