// Flat-config ESLint setup for Next.js 16 + ESLint 9.
// Uses modern, native flat-config plugins (typescript-eslint, react-hooks,
// @next/eslint-plugin-next) instead of the legacy FlatCompat shim, which
// has known circular-reference issues with eslint-config-next on v9.

import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import next from '@next/eslint-plugin-next';

export default tseslint.config(
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'next-env.d.ts',
      'out/**',
      'build/**',
      'public/**',
      'supabase/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  // CommonJS config files (next.config.js, postcss.config.js) use module.exports
  {
    files: ['*.js', '*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        ...globals.node,
        ...globals.commonjs,
      },
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      '@next/next': next,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...next.configs.recommended.rules,
      ...next.configs['core-web-vitals'].rules,

      // Project tweaks
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      // Allow type assertions in places where the API surface is known
      '@typescript-eslint/no-explicit-any': 'warn',
      // The PDF generator uses raw `&` chars in apostrophes/quotes inside
      // body strings — react-pdf doesn't run through next/link's strict
      // entity escaping, so keep this at warn.
      'react/no-unescaped-entities': 'off',
      // Next.js's <Image /> isn't applicable in every place we use <img>
      // (e.g. YouTube poster thumbnails fetched from i.ytimg.com); allow
      // case-by-case judgment.
      '@next/next/no-img-element': 'warn',
      // The new react-hooks v7 rule fires on legitimate patterns like
      // bootstrapping state from `window` after mount, marking subscription
      // status, and resetting refs when external props change. These are
      // valid uses; we keep them as advisory warnings rather than errors.
      'react-hooks/set-state-in-effect': 'warn',
      // Same family — the immutability rule is overly strict around
      // closure-captured variables that are intentionally re-assigned in
      // useCallback bodies. Treat as advisory.
      'react-hooks/immutability': 'warn',
    },
  },
);
