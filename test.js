// Rule tests: run with `npm test` (node:test + ESLint's built-in RuleTester).
//
// Two modes (see docs/rules/enforce-runtime-edge.md):
//   forbid  (default)  follows the Next.js docs: the Edge runtime is deprecated.
//   require (legacy)   the behaviour of 1.x, kept for Cloudflare Pages with next-on-pages.
// The "require" block is the regression lock for the 1.x behaviour: do not loosen it.
const path = require('node:path');
const { RuleTester } = require('eslint');
const rule = require('./lib/rules/enforce-runtime-edge');

const ruleTester = new RuleTester({
  languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
});

const abs = (file) => path.join(__dirname, file);
const PAGE = abs('src/app/page.js');

const docs = 'https://nextjs.org/docs/messages/edge-runtime-deprecated';
const forbidMessage = `Remove export const runtime = "edge"; the Edge runtime is deprecated in Next.js. See ${docs}`;
const requireMessage = `Expected export const runtime = "edge"; in app folder (mode "require"). Note: Next.js deprecates the Edge runtime, see ${docs}`;
const requireMode = [{ mode: 'require' }];

// ---------------------------------------------------------------------------
// Default mode: forbid
// ---------------------------------------------------------------------------
ruleTester.run('enforce-runtime-edge (default: forbid)', rule, {
  valid: [
    { filename: PAGE, code: 'export default function Page() {}' },
    { filename: PAGE, code: '' },
    { filename: PAGE, code: '// comment only' },
    { filename: PAGE, code: "export const runtime = 'nodejs';" },
    { filename: PAGE, code: 'export const dynamic = "force-static";' },
    { filename: abs('src/lib/util.js'), code: 'export const runtime = "edge";' }, // outside src/app
  ],
  invalid: [
    {
      filename: PAGE,
      code: 'export const runtime = "edge";\nexport default function Page() {}',
      errors: [{ message: forbidMessage }],
      output: 'export default function Page() {}',
    },
    {
      filename: PAGE,
      code: "export const runtime = 'edge';\nexport default 1;",
      errors: [{ message: forbidMessage }],
      output: 'export default 1;',
    },
    {
      filename: PAGE,
      code: "export const runtime = 'experimental-edge';\nexport default 1;",
      errors: [{ message: forbidMessage }],
      output: 'export default 1;',
    },
    {
      filename: PAGE,
      code: 'export const runtime = `edge`;\nexport default 1;',
      errors: [{ message: forbidMessage }],
      output: 'export default 1;',
    },
    {
      filename: PAGE,
      code: "import a from 'a';\n\nexport const runtime = 'edge';\n\nexport default a;",
      errors: [{ message: forbidMessage }],
      output: "import a from 'a';\n\n\nexport default a;",
    },
    {
      filename: PAGE,
      code: "'use client';\nexport const runtime = 'edge';\nexport default 1;",
      errors: [{ message: forbidMessage }],
      output: "'use client';\nexport default 1;",
    },
    {
      // Last statement without trailing newline.
      filename: PAGE,
      code: "export default 1;\nexport const runtime = 'edge';",
      errors: [{ message: forbidMessage }],
      output: 'export default 1;\n',
    },
    {
      // Several declarators: report, but do not guess a safe removal.
      filename: PAGE,
      code: "export const dynamic = 'force-static', runtime = 'edge';",
      errors: [{ message: forbidMessage }],
      output: null,
    },
  ],
});

// ---------------------------------------------------------------------------
// mode: forbid, explicit option behaves like the default
// ---------------------------------------------------------------------------
ruleTester.run('enforce-runtime-edge (mode forbid, explicit)', rule, {
  valid: [{ filename: PAGE, code: 'export default 1;', options: [{ mode: 'forbid' }] }],
  invalid: [
    {
      filename: PAGE,
      code: "export const runtime = 'edge';\nexport default 1;",
      options: [{ mode: 'forbid' }],
      errors: [{ message: forbidMessage }],
      output: 'export default 1;',
    },
  ],
});

// ---------------------------------------------------------------------------
// mode: require (legacy 1.x behaviour, regression lock)
// ---------------------------------------------------------------------------
ruleTester.run('enforce-runtime-edge (mode require, legacy)', rule, {
  valid: [
    // The two cases from the original 1.x test file.
    { filename: PAGE, code: 'export const runtime = "edge";', options: requireMode },
    { filename: PAGE, code: 'export const runtime = "edge";\n// Some valid file', options: requireMode },
    // Quote style and declaration keyword do not matter.
    { filename: PAGE, code: "export const runtime = 'edge';", options: requireMode },
    { filename: PAGE, code: "export let runtime = 'edge';", options: requireMode },
    // Client components and server actions cannot export runtime: skipped.
    { filename: PAGE, code: '"use client";\nexport default function A() {}', options: requireMode },
    { filename: PAGE, code: '"use server";\nexport async function a() {}', options: requireMode },
    // Only src/app is checked.
    { filename: abs('src/lib/util.js'), code: 'export const x = 1;', options: requireMode },
    { filename: abs('app/page.js'), code: 'export const x = 1;', options: requireMode },
    { filename: abs('src/pages/a.js'), code: 'export const x = 1;', options: requireMode },
    // The value is declared somewhere the rule cannot see: no false positive, no broken autofix.
    { filename: PAGE, code: "const runtime = 'edge';\nexport { runtime };", options: requireMode },
    { filename: PAGE, code: "export const dynamic = 'force-static', runtime = 'edge';", options: requireMode },
  ],
  invalid: [
    {
      // Original 1.x case: no imports, insert before the first statement.
      filename: PAGE,
      code: 'export const x = 1;',
      options: requireMode,
      errors: [{ message: requireMessage }],
      output: 'export const runtime = "edge";\n\nexport const x = 1;',
    },
    {
      // Insert after the last import.
      filename: PAGE,
      code: 'import a from "a";\nexport const x = a;',
      options: requireMode,
      errors: [{ message: requireMessage }],
      output: 'import a from "a";\n\nexport const runtime = "edge";\n\nexport const x = a;',
    },
    {
      // Directives other than use client/server do not count; imports still win as anchor.
      filename: PAGE,
      code: "'use strict';\nimport a from 'a';\nexport default a;",
      options: requireMode,
      errors: [{ message: requireMessage }],
      output: "'use strict';\nimport a from 'a';\n\nexport const runtime = \"edge\";\n\nexport default a;",
    },
    {
      // 1.x crashed on an empty file (body[0] is undefined).
      filename: PAGE,
      code: '',
      options: requireMode,
      errors: [{ message: requireMessage }],
      output: 'export const runtime = "edge";\n',
    },
    {
      // 1.x crashed on a comment-only file as well.
      filename: PAGE,
      code: '// nothing here',
      options: requireMode,
      errors: [{ message: requireMessage }],
      output: 'export const runtime = "edge";\n// nothing here',
    },
    {
      // 1.x added a second declaration, which does not parse. Now the value is replaced.
      filename: PAGE,
      code: "export const runtime = 'nodejs';\nexport default 1;",
      options: requireMode,
      errors: [{ message: requireMessage }],
      output: 'export const runtime = "edge";\nexport default 1;',
    },
    {
      filename: PAGE,
      code: "export const runtime = 'experimental-edge';\nexport default 1;",
      options: requireMode,
      errors: [{ message: requireMessage }],
      output: 'export const runtime = "edge";\nexport default 1;',
    },
    {
      // Several declarators with another value: report only, never produce broken code.
      filename: PAGE,
      code: "export const dynamic = 'force-static', runtime = 'nodejs';",
      options: requireMode,
      errors: [{ message: requireMessage }],
      output: null,
    },
    {
      // A runtime computed at run time cannot be replaced safely.
      filename: PAGE,
      code: 'export const runtime = process.env.RUNTIME;',
      options: requireMode,
      errors: [{ message: requireMessage }],
      output: null,
    },
  ],
});
