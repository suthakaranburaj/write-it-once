import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import comments from '@eslint-community/eslint-plugin-eslint-comments';
import { defineConfig, globalIgnores } from 'eslint/config';
import importPlugin from 'eslint-plugin-import';
import security from 'eslint-plugin-security';
import sonarjs from 'eslint-plugin-sonarjs';
import tseslint from 'typescript-eslint';

// The rules apply to people and AI agents alike. To disable one for a single line, give the reason next to it:
// // eslint-disable-next-line <rule> -- <reason>

const inProject = (...parts) => path.join(import.meta.dirname, ...parts);
const listFolders = (folder) => {
  if (!existsSync(inProject(folder))) return [];
  const entries = readdirSync(inProject(folder), { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map(({ name }) => name);
};

const hasFrontend = existsSync(inProject('client'));
const TYPESCRIPT = ['**/*.{ts,tsx}'];
const TESTS = ['**/*.test.{ts,tsx}', '*/tests/**', 'e2e/**'];
const CONFIG_FILES = ['**/*.config.{ts,mjs}'];

// Naming rules. `isTsx` also allows component names such as NoteCard.
const NAME_OF_YES_OR_NO = { regex: '^(is|has|can|should)[A-Z]|^(IS|HAS|CAN|SHOULD)_', match: true };
const nameRules = ({ isTsx }) => [
  { selector: 'default', format: ['camelCase'], leadingUnderscore: 'allow' },
  { selector: 'import', format: null },
  {
    selector: 'variable',
    format: ['camelCase', 'UPPER_CASE', ...(isTsx ? ['PascalCase'] : [])],
    leadingUnderscore: 'allow',
  },
  { selector: 'variable', modifiers: ['destructured'], format: null },
  // Mongoose models are classes, such as NoteModel.
  { selector: 'variable', filter: 'Model$', format: ['camelCase', 'PascalCase'] },
  { selector: 'function', format: isTsx ? ['camelCase', 'PascalCase'] : ['camelCase'] },
  { selector: 'typeLike', format: ['PascalCase'] },
  { selector: ['memberLike', 'property'], format: null },
];
const yesOrNoRules = [
  {
    selector: ['variable', 'parameter'],
    types: ['boolean'],
    format: ['camelCase', 'UPPER_CASE'],
    leadingUnderscore: 'allow',
    custom: NAME_OF_YES_OR_NO,
  },
  { selector: 'variable', types: ['boolean'], modifiers: ['destructured'], format: null },
];

// Import rules. In ESLint's flat config a later block replaces a rule's options instead of merging them, so every list
// is assembled from these parts.
const PARENT_FOLDER = { group: ['../*'], message: 'Start the path with @/ instead of ../' };
const UUID = { name: 'uuid', message: 'Create ids with newId from @/helpers/ids.' };
const ANY_FEATURE = {
  group: ['@/modules/*'],
  message: 'Shared code must not depend on a feature. Let the feature pass in what is needed.',
};
const DATABASE = { group: ['@/database/*'], message: "Only a feature's service uses the database." };
const insideOfFeatures = (own) => ({
  group: ['@/modules/*/*', ...(own ? [`!@/modules/${own}/*`] : [])],
  message: 'Use another feature only through its index file: @/modules/<feature>',
});
const limitImports = (...patterns) => ['error', { paths: [UUID], patterns: [PARENT_FOLDER, ...patterns] }];

// Syntax that is never allowed, or only in a single file.
const ALWAYS = [
  {
    selector: 'ExportAllDeclaration',
    message: 'Export by name, so that readers can see where each export comes from.',
  },
  {
    selector:
      ':matches(Identifier[name=/^\\$(query|execute)RawUnsafe$/], Literal[value=/^\\$(query|execute)RawUnsafe$/])',
    message: 'Never build SQL from strings. Use $queryRaw`...` or $executeRaw`...`, which send the values separately.',
  },
  {
    // The parser sees "?" for each value, so ${points}.0 arrives as "? .0" and '%${word}%' as the text "%?%".
    selector:
      'TaggedTemplateExpression[tag.property.name=/^(\\$(query|execute)Raw|sql)$/] > TemplateLiteral > TemplateElement:not(:first-child)[value.raw=/^[.\\w%\'"]/]',
    message:
      'In raw SQL, nothing may directly touch a ${value}. Write CAST(${value} AS REAL), or put the whole text into the value.',
  },
  {
    selector: 'AssignmentExpression[left.property.name=/^(inner|outer)HTML$/]',
    message: 'Raw HTML can run injected code. Use textContent or a React component.',
  },
  {
    selector: 'Identifier[name="randomUUID"]',
    message: 'Create ids with newId from server/src/helpers/ids.ts, so that they sort by time.',
  },
];
const ENVIRONMENT = {
  selector: 'MemberExpression[object.name="process"][property.name="env"]',
  message: 'Only settings.ts reads environment variables. Add the setting there and to .env.example.',
};
const ANSWERS = {
  selector: [
    'CallExpression[callee.property.name=/^(json|send|end)$/]',
    ':matches([callee.object.name=/^res(ponse)?$/], [callee.object.callee.object.name=/^res(ponse)?$/])',
    // Reading a fetch response is response.json() without arguments, so that stays allowed.
    ':matches([arguments.length>0], [callee.property.name="end"])',
  ].join(''),
  message: 'Respond with sendSuccess, sendCreated, sendList or sendFile from @/helpers/answers.',
};
const FETCH_MESSAGE = 'Use the api helper in client/ and fetchJson in server/. Both have a timeout and clear errors.';

const forServer = [
  {
    files: ['server/src/**/*.ts'],
    rules: {
      'no-restricted-imports': limitImports(insideOfFeatures()),
      'no-restricted-syntax': ['error', ...ALWAYS, ENVIRONMENT, ANSWERS],
    },
  },
  {
    files: ['server/src/{helpers,middleware,database}/**/*.ts'],
    rules: { 'no-restricted-imports': limitImports(ANY_FEATURE) },
  },
  ...listFolders('server/src/modules').flatMap((feature) => [
    {
      files: [`server/src/modules/${feature}/**/*.ts`],
      rules: { 'no-restricted-imports': limitImports(insideOfFeatures(feature)) },
    },
    {
      files: [`server/src/modules/${feature}/**/*.{routes,controller}.ts`],
      rules: { 'no-restricted-imports': limitImports(insideOfFeatures(feature), DATABASE) },
    },
  ]),
  { files: ['server/src/settings.ts'], rules: { 'no-restricted-syntax': ['error', ...ALWAYS, ANSWERS] } },
  { files: ['server/src/helpers/answers.ts'], rules: { 'no-restricted-syntax': ['error', ...ALWAYS, ENVIRONMENT] } },
  { files: ['server/src/helpers/fetch-json.ts'], rules: { 'no-restricted-globals': 'off' } },
  {
    files: ['server/src/helpers/ids.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [PARENT_FOLDER, ANY_FEATURE] }] },
  },
  {
    files: ['server/**/*.test.ts', 'server/tests/**/*.ts', 'server/scripts/**/*.ts'],
    rules: { 'no-restricted-imports': limitImports(), 'no-restricted-syntax': ['error', ...ALWAYS] },
  },
];

// Next.js ships its own rules, including those for React, hooks and accessibility.
async function loadNextRules() {
  const { default: blocks } = await import('eslint-config-next/core-web-vitals');
  return blocks
    .filter(({ rules }) => rules)
    .map(({ plugins, ...block }) => ({
      ...block,
      files: ['client/**/*.{ts,tsx}'],
      // ESLint rejects two instances of the same plugin.
      plugins: plugins?.import ? { ...plugins, import: importPlugin } : plugins,
    }));
}

const FRONTEND_FEATURES = 'client/src/components/features';
const keepFeaturesApart = (feature) => ({
  files: [`${FRONTEND_FEATURES}/${feature}/**/*.{ts,tsx}`],
  rules: {
    'import/no-restricted-paths': [
      'error',
      {
        zones: [
          {
            target: inProject(FRONTEND_FEATURES, feature),
            from: inProject(FRONTEND_FEATURES),
            except: [`./${feature}`],
            message: 'A feature never imports another one. Combine them in a page, or move shared code to common/.',
          },
        ],
      },
    ],
  },
});

const forClient = [
  {
    files: ['client/**/*.{ts,tsx}'],
    settings: { next: { rootDir: 'client' } },
    rules: {
      'react/jsx-no-literals': 'error',
      'react/no-danger': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'jsx-a11y/alt-text': ['error', { elements: ['img'], img: ['Image'] }],
      'jsx-a11y/control-has-associated-label': 'error',
      // The rule can only detect a missing association through htmlFor, because label texts come from `messages`.
      'jsx-a11y/label-has-associated-control': ['error', { assert: 'htmlFor' }],
    },
  },
  ...listFolders(FRONTEND_FEATURES).map(keepFeaturesApart),
  { files: ['client/src/**/*.{ts,tsx}'], rules: { 'no-restricted-syntax': ['error', ...ALWAYS, ENVIRONMENT] } },
  { files: ['client/src/settings.ts'], rules: { 'no-restricted-syntax': ['error', ...ALWAYS] } },
  { files: ['client/src/helpers/api.ts'], rules: { 'no-restricted-globals': 'off' } },
  // Next.js finds pages and layouts by their default export.
  { files: ['client/src/app/**/*.{ts,tsx}'], rules: { 'import/no-default-export': 'off' } },
];

const forTypescript = {
  files: TYPESCRIPT,
  extends: [tseslint.configs.strictTypeChecked],
  languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
  rules: {
    '@typescript-eslint/naming-convention': ['error', ...nameRules({ isTsx: false }), ...yesOrNoRules],
    // Reports every plain object in a Mongoose schema.
    '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    '@typescript-eslint/no-invalid-void-type': ['error', { allowAsThisParameter: true }],
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    '@typescript-eslint/switch-exhaustiveness-check': ['error', { considerDefaultExhaustiveForUnions: true }],
  },
};

const forEverything = {
  files: ['**/*.{ts,tsx,mjs}'],
  plugins: { import: importPlugin, security, sonarjs, '@eslint-community/eslint-comments': comments },
  linterOptions: { reportUnusedDisableDirectives: 'error' },
  settings: {
    'import/parsers': { '@typescript-eslint/parser': ['.ts', '.tsx'] },
    // Without each side's tsconfig.json, @/ paths would hide circular imports.
    'import/resolver': {
      // A relative path, because brackets in a parent folder's name would be read as a glob pattern.
      typescript: {
        project: ['server', 'client']
          .map((side) => path.relative(process.cwd(), inProject(side, 'tsconfig.json')))
          .filter(existsSync),
      },
    },
  },
  rules: {
    'max-lines-per-function': ['error', 50],
    'max-params': ['error', 4],
    'max-depth': ['error', 3],
    complexity: ['error', 10],
    eqeqeq: 'error',
    'no-console': 'error',
    'no-empty': 'error',
    'no-eval': 'error',
    'no-restricted-globals': ['error', { name: 'fetch', message: FETCH_MESSAGE }],
    'no-restricted-imports': limitImports(),
    'no-restricted-syntax': ['error', ...ALWAYS],
    'import/enforce-node-protocol-usage': ['error', 'always'],
    'import/no-cycle': 'error',
    'import/no-default-export': 'error',
    'import/no-mutable-exports': 'error',
    'import/order': [
      'error',
      {
        groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
        pathGroups: [
          { pattern: '@/**', group: 'internal' },
          { pattern: '@tests/**', group: 'internal', position: 'after' },
        ],
        'newlines-between': 'never',
        alphabetize: { order: 'asc', caseInsensitive: true },
      },
    ],
    'security/detect-child-process': 'error',
    'security/detect-eval-with-expression': 'error',
    'sonarjs/cognitive-complexity': ['error', 15],
    'sonarjs/no-commented-code': 'error',
    'sonarjs/no-hardcoded-passwords': 'error',
    'sonarjs/no-hardcoded-secrets': 'error',
    'sonarjs/no-identical-functions': 'error',
    'sonarjs/no-nested-conditional': 'error',
    'sonarjs/slow-regex': 'error',
    '@eslint-community/eslint-comments/no-unlimited-disable': 'error',
    '@eslint-community/eslint-comments/require-description': 'error',
  },
};

export default defineConfig(
  globalIgnores([
    '**/.next/',
    'client/next-env.d.ts',
    'client/src/types/api.ts',
    'server/src/database/generated/',
    'playwright-report/',
    'test-results/',
    // Skill packs put their own files there.
    '.agents/',
    '.claude/',
    '.cursor/',
    '.opencode/',
  ]),
  ...(hasFrontend ? await loadNextRules() : []),
  forEverything,
  { files: ['**/*.mjs'], extends: [tseslint.configs.strict] },
  forTypescript,
  ...forServer,
  ...(hasFrontend ? forClient : []),
  {
    files: ['**/*.tsx'],
    rules: {
      'max-lines-per-function': ['error', 100],
      '@typescript-eslint/naming-convention': ['error', ...nameRules({ isTsx: true }), ...yesOrNoRules],
    },
  },
  { files: ['scripts/**', 'server/scripts/**', ...TESTS], rules: { 'no-console': 'off' } },
  // The scripts can use neither the api helper nor fetchJson.
  { files: ['scripts/**'], rules: { 'no-restricted-globals': 'off' } },
  { files: CONFIG_FILES, rules: { 'import/no-default-export': 'off' } },
  {
    files: TESTS,
    // Users never see the text of a component in a test.
    rules: { 'max-lines-per-function': 'off', 'no-restricted-globals': 'off', 'react/jsx-no-literals': 'off' },
  },
);
