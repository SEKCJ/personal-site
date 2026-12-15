import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import neostandard from 'neostandard'

export default defineConfig([
  // Next.js rules: React, hooks, a11y, Core Web Vitals, TypeScript
  ...nextVitals,
  ...nextTs,

  // StandardJS style (no semicolons, single quotes, ...) with TypeScript support.
  ...neostandard({ ts: true }),

  // Use array methods (map, filter, reduce, some, find) instead of loops
  {
    rules: {
      'no-restricted-syntax': ['error', ...[
        'ForStatement',
        'ForInStatement',
        'ForOfStatement',
        'WhileStatement',
        'DoWhileStatement'
      ].map(selector => ({
        selector,
        message: 'Use an array method (map, filter, reduce, some, find) instead of a loop.'
      }))]
    }
  },

  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts'
  ])
])
