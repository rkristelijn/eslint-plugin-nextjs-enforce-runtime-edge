# enforce-runtime-edge

Controls `export const runtime = "edge"` in files under `src/app`.

Fixable with `--fix`.

## Why the default is "forbid"

Next.js documents the Edge runtime as deprecated: remove the `runtime` export, the Node.js runtime is the default and
no replacement is needed. With Cache Components enabled the export must go entirely.

- https://nextjs.org/docs/messages/edge-runtime-deprecated
- https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config/runtime

Cloudflare's `@cloudflare/next-on-pages` (which needed the export on every route) is deprecated and archived. Its
replacements, OpenNext and vinext, do not use the Edge runtime.

## Options

```js
{ mode: 'forbid' | 'require' } // default: 'forbid'
```

| Mode      | Reports                                                              | Autofix                               |
| --------- | -------------------------------------------------------------------- | ------------------------------------- |
| `forbid`  | `runtime = 'edge'` or `'experimental-edge'` (also as template literal) | Removes the statement                 |
| `require` | A missing `export const runtime = "edge"`, or another value          | Inserts it, or replaces the value     |

`require` is the 1.x behaviour, for projects that still deploy with next-on-pages. In this mode files with a
`"use client"` or `"use server"` directive are skipped, and `export { runtime }` is accepted as is.

The autofix never produces a second `runtime` declaration. If the declaration cannot be changed safely (several
declarators in one statement, a computed value) the rule only reports.

## Examples

Default (`forbid`):

```js
// incorrect
export const runtime = 'edge';

// correct
export const runtime = 'nodejs';
// or no runtime export at all
```

`{ mode: 'require' }`:

```js
// incorrect
export default function Page() {}

// correct
export const runtime = 'edge';
export default function Page() {}
```
