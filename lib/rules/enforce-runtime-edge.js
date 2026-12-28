const hasUseClientDirective = require('./has-use-client');
const hasUseServerDirective = require('./has-use-server');

// Modes:
//   forbid  (default) Next.js docs: the Edge runtime is deprecated, remove the export.
//   require (legacy)  Cloudflare Pages with @cloudflare/next-on-pages: every route needs the export.
const MODE_FORBID = 'forbid';
const MODE_REQUIRE = 'require';

const EDGE = 'edge';
const DEPRECATED_EDGE_VALUES = new Set([EDGE, 'experimental-edge']);

const EXPORT_EDGE = 'export const runtime = "edge";';

/** Static string value of a literal or an expression-free template literal, else undefined. */
function staticString(node) {
  if (!node) return undefined;
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0].value.cooked;
  return undefined;
}

/** Every top-level export that exposes the name `runtime`, as a declarator or as an export specifier. */
function findRuntimeExports(body) {
  const found = [];
  for (const statement of body) {
    if (statement.type !== 'ExportNamedDeclaration') continue;

    const declaration = statement.declaration;
    if (declaration && declaration.type === 'VariableDeclaration') {
      for (const declarator of declaration.declarations) {
        if (declarator.id.type === 'Identifier' && declarator.id.name === 'runtime') {
          found.push({ kind: 'declaration', statement, declarator, value: staticString(declarator.init) });
        }
      }
    }

    for (const specifier of statement.specifiers) {
      const name = specifier.exported.name ?? specifier.exported.value;
      if (name === 'runtime') found.push({ kind: 'specifier', statement });
    }
  }
  return found;
}

/** Range of the statement plus the whitespace up to and including its line break. */
function statementRangeWithLineBreak(statement, text) {
  let end = statement.range[1];
  while (text[end] === ' ' || text[end] === '\t') end++;
  if (text[end] === '\r') end++;
  if (text[end] === '\n') end++;
  return [statement.range[0], end];
}

function checkForbid(context, program) {
  const sourceCode = context.sourceCode ?? context.getSourceCode();

  for (const exported of findRuntimeExports(program.body)) {
    if (exported.kind !== 'declaration' || !DEPRECATED_EDGE_VALUES.has(exported.value)) continue;

    const { statement } = exported;
    const isOnlyDeclarator = statement.declaration.declarations.length === 1;

    context.report({
      node: statement,
      messageId: 'forbidRuntimeEdge',
      // Several declarators in one statement: report only, a safe removal is not obvious.
      fix: isOnlyDeclarator ? (fixer) => fixer.removeRange(statementRangeWithLineBreak(statement, sourceCode.text)) : null,
    });
  }
}

function checkRequire(context, program) {
  if (hasUseClientDirective(program.body) || hasUseServerDirective(program.body)) return;

  const runtimeExports = findRuntimeExports(program.body);

  // `export { runtime }` hides the value: assume it is right instead of reporting a false positive.
  const isSatisfied = runtimeExports.some((exported) => exported.kind === 'specifier' || exported.value === EDGE);
  if (isSatisfied) return;

  if (runtimeExports.length === 0) {
    context.report({ node: program, messageId: 'enforceRuntimeEdge', fix: (fixer) => insertRuntimeEdge(fixer, program) });
    return;
  }

  // Another value is declared (nodejs, experimental-edge, a template literal ...). A second
  // declaration would not parse, so only fix the plain single-declarator case, by replacing the value.
  const [only] = runtimeExports;
  const canReplace =
    runtimeExports.length === 1 &&
    only.statement.declaration.declarations.length === 1 &&
    only.value !== undefined;

  context.report({
    node: program,
    messageId: 'enforceRuntimeEdge',
    fix: canReplace ? (fixer) => fixer.replaceText(only.declarator.init, '"edge"') : null,
  });
}

function insertRuntimeEdge(fixer, program) {
  const imports = program.body.filter((statement) => statement.type === 'ImportDeclaration');
  const lastImport = imports[imports.length - 1];

  if (lastImport) return fixer.insertTextAfter(lastImport, `\n\n${EXPORT_EDGE}\n`);
  if (program.body[0]) return fixer.insertTextBefore(program.body[0], `${EXPORT_EDGE}\n\n`);
  return fixer.insertTextAfterRange([0, 0], `${EXPORT_EDGE}\n`); // empty or comment-only file
}

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Next.js deprecates the Edge runtime: forbid export const runtime = "edge" (default), or require it for Cloudflare Pages (mode "require")',
      url: 'https://github.com/rkristelijn/eslint-plugin-nextjs-enforce-runtime-edge/blob/main/docs/rules/enforce-runtime-edge.md',
      recommended: false,
    },
    fixable: 'code',
    messages: {
      enforceRuntimeEdge:
        'Expected export const runtime = "edge"; in app folder (mode "require"). Note: Next.js deprecates the Edge runtime, see https://nextjs.org/docs/messages/edge-runtime-deprecated',
      forbidRuntimeEdge:
        'Remove export const runtime = "edge"; the Edge runtime is deprecated in Next.js. See https://nextjs.org/docs/messages/edge-runtime-deprecated',
    },
    schema: [
      {
        type: 'object',
        properties: { mode: { enum: [MODE_FORBID, MODE_REQUIRE] } },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const mode = context.options[0]?.mode ?? MODE_FORBID;

    return {
      Program(program) {
        const filename = (context.filename ?? context.getFilename()).replace(/\\/g, '/');
        if (!filename.includes('/src/app/')) return;

        if (mode === MODE_REQUIRE) checkRequire(context, program);
        else checkForbid(context, program);
      },
    };
  },
};
