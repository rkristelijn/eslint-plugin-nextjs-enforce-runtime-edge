# eslint-plugin-nextjs-enforce-runtime-edge

ESLint rule for `export const runtime = "edge"` in the Next.js `src/app` directory.

> **Note:** Next.js documents the Edge runtime as deprecated and advises removing the export
> ([docs](https://nextjs.org/docs/messages/edge-runtime-deprecated)). Cloudflare's `@cloudflare/next-on-pages` is
> deprecated as well. The default of this rule therefore **forbids** the export. The original behaviour (require the
> export on every route) is still available with `{ mode: 'require' }`.

## Installation

```sh
npm install -D eslint-plugin-nextjs-enforce-runtime-edge
```

Requires ESLint 9 (flat config).

## Usage

```js
// eslint.config.mjs
import enforceRuntimeEdge from 'eslint-plugin-nextjs-enforce-runtime-edge';

export default [
  {
    files: ['src/app/**/*.{js,ts,tsx}'],
    plugins: { 'nextjs-enforce-runtime-edge': enforceRuntimeEdge },
    rules: {
      // Default: report and remove the deprecated export.
      'nextjs-enforce-runtime-edge/enforce-runtime-edge': 'error',
    },
  },
];
```

For `.cjs`, use `const enforceRuntimeEdge = require('eslint-plugin-nextjs-enforce-runtime-edge');` and
`module.exports = [...]`.

### Keep the old behaviour (require the export)

Only for projects that still need the Edge runtime on every route, for example with `@cloudflare/next-on-pages`:

```js
rules: {
  'nextjs-enforce-runtime-edge/enforce-runtime-edge': ['error', { mode: 'require' }],
},
```

Then `npx eslint . --fix` adds `export const runtime = "edge";` where it is missing.

## Rule details

See [docs/rules/enforce-runtime-edge.md](./docs/rules/enforce-runtime-edge.md) for the modes, the autofix behaviour and
examples.

## Contribution

Open an issue or PR on the GitHub repository. See the [dev docs](./docs/README.md).
