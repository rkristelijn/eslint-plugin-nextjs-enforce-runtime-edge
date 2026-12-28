// Rule tests: run with `npm test` (node:test + ESLint's built-in RuleTester).
const { RuleTester } = require('eslint');
const rule = require('./lib/rules/enforce-runtime-edge');

const ruleTester = new RuleTester({
  languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
});

const path = require('node:path');
const abs = (p) => path.join(__dirname, p);

const message = 'Expected export const runtime = "edge"; in app folder';

ruleTester.run('enforce-runtime-edge', rule, {
  valid: [
    { filename: abs('src/app/page.js'), code: 'export const runtime = "edge";' },
    { filename: abs('src/app/page.js'), code: '"use client";\nexport default function A() {}' },
    { filename: abs('src/app/actions.js'), code: '"use server";\nexport async function a() {}' },
    { filename: abs('src/lib/util.js'), code: 'export const x = 1;' },
  ],
  invalid: [
    {
      filename: abs('src/app/page.js'),
      code: 'export const x = 1;',
      errors: [{ message }],
      output: 'export const runtime = "edge";\n\nexport const x = 1;',
    },
    {
      filename: abs('src/app/page.js'),
      code: 'import a from "a";\nexport const x = a;',
      errors: [{ message }],
      output: 'import a from "a";\n\nexport const runtime = "edge";\n\n\nexport const x = a;',
    },
  ],
});
