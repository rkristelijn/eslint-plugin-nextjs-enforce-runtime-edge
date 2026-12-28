# ESLint Plugin for Next.js on Cloudflare Pages to Enforce Edge Runtime

> **Legacy.** This plugin is only for projects that still deploy with `@cloudflare/next-on-pages`, where every route needs
> `export const runtime = 'edge'`. That stack is end of life:
>
> - `@cloudflare/next-on-pages` is deprecated and its repository is archived. Cloudflare points to OpenNext and vinext
>   instead: https://github.com/cloudflare/next-on-pages
> - Next.js documents the Edge runtime as deprecated and advises removing the export:
>   https://nextjs.org/docs/messages/edge-runtime-deprecated
> - OpenNext on Cloudflare runs on the Node.js runtime, so the export has to go when you migrate:
>   https://opennext.js.org/cloudflare
>
> There are no new features planned. Do not add this plugin to a new project.

This ESLint plugin enforces the inclusion of `export const runtime = "edge";` for files in the Next.js `src/app`
directory, ensuring compliance with the Cloudflare Pages edge runtime.

The rule helps to:

- Warn or error when the declaration is missing.
- Automatically fix the issue (if configured to run with `--fix`).

## Installation

```sh
npm install -D eslint-plugin-nextjs-enforce-runtime-edge
```

Requires ESLint 9 (flat config).

## Usage

The plugin key you choose in `plugins` must be the prefix you use in `rules`. Both examples use
`nextjs-enforce-runtime-edge`.

### Configuration for .cjs

```js
// eslint.config.cjs
const enforceRuntimeEdge = require('eslint-plugin-nextjs-enforce-runtime-edge');

module.exports = [
  // Other rules or base configurations...

  // Enforce "runtime = 'edge';" in src/app files
  {
    files: ['src/app/**/*.ts', 'src/app/**/*.tsx'],
    ignores: ['src/app/**/*.test.ts', 'src/app/**/*.test.tsx'],
    plugins: {
      'nextjs-enforce-runtime-edge': enforceRuntimeEdge,
    },
    rules: {
      'nextjs-enforce-runtime-edge/enforce-runtime-edge': 'error',
    },
  },
];
```

### Configuration for .mjs

```js
// eslint.config.mjs
import enforceRuntimeEdge from 'eslint-plugin-nextjs-enforce-runtime-edge';

export default [
  // Other rules or base configurations...

  // Enforce "runtime = 'edge';" in src/app files
  {
    files: ['src/app/**/*.ts', 'src/app/**/*.tsx'],
    ignores: ['src/app/**/*.test.ts', 'src/app/**/*.test.tsx'],
    plugins: {
      'nextjs-enforce-runtime-edge': enforceRuntimeEdge,
    },
    rules: {
      'nextjs-enforce-runtime-edge/enforce-runtime-edge': 'error',
    },
  },
];
```

TypeScript files need a TypeScript parser (for example `typescript-eslint`) in your own configuration.

## Running ESLint

```sh
npx eslint . --fix
```

## Auto-fix behavior

With `--fix` the plugin adds `export const runtime = "edge";` (double quotes) after the last import, or before the first
statement when there are no imports.

- Fixable: yes
- Rule name: `nextjs-enforce-runtime-edge/enforce-runtime-edge`
- Skipped: files with a top-level `"use client"` or `"use server"` directive, and files outside `src/app`.

## Known limitations

- An empty file or a comment-only file under `src/app` crashes ESLint.
- If `runtime` is already exported with another value (`'nodejs'`, a template literal, `export { runtime }`, several
  declarators), the rule still reports it and the autofix adds a second declaration that does not parse.

Both are fixed in draft pull request #1 of this repository,
which is kept as a draft because the plugin is legacy.

## Contribution

Issues and pull requests are welcome, but see the legacy notice above. See the [dev docs](./docs/README.md).
