// ESLint 9 flat config — HostelEnglishPWA
// Reglas: TypeScript recomendadas + React + React Hooks. Sin reglas type-aware
// (no hace falta proyecto TS en el linter; tsc ya se ejecuta aparte).
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'dev-dist/**',
      'node_modules/**',
      'coverage/**',
      // Deuda técnica (decisión de Michel, 17/11): 'acceptBtn' sin usar en el test legal de cookies. No se toca tests/ sin autorización (ACL Blue del hook).
      'tests/legal/cookies.test.js',
      'playwright-report/**',
      'test-results/**',
      '.worktrees/**',
      'graft/**',
      'public/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
      globals: {
        ...globals.browser,
        ...globals.es2022,
        ...globals.node,
      },
    },
    settings: {
      react: { version: 'detect' },
    },
    plugins: {
      react,
      'react-hooks': reactHooks,
    },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
    },
  },
);
