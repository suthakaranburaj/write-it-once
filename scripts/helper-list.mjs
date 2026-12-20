// Writes docs/helpers.md, the list of everything that is shared, from the code: node scripts/helper-list.mjs [--check]
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { messages } from './lib/messages.mjs';
import { readProject } from './lib/project.mjs';
import { runScript, updateWrittenFile } from './lib/written-file.mjs';

const FILE = 'docs/helpers.md';
const TITLE = `# Helpers

Written by scripts/helper-list.mjs from the code. Search here before you write a function, and don't read the whole file.
`;
// Scripts that change old data belong to one day and not to everybody.
const NOT_SHARED = /\.test\.tsx?$|^generated\/|^changes\//;
const FIRST_SENTENCE = /^.*?[.!?](?=\s|$)/;
const NAME_FORMAT = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;

await runScript(async () => {
  const project = readProject();
  const sections = [
    ['Server', listHelpers(project.root, 'server', listServerSources(project))],
    ...(project.hasFrontend
      ? [['Client', listHelpers(project.root, 'client', ['client/src/helpers', 'client/src/hooks'])]]
      : []),
    ['From libraries that are installed', await listLibraryHelpers(project)],
  ];
  const undescribed = sections.flatMap(([, helpers]) => helpers.filter(({ problem }) => problem));
  if (undescribed.length > 0) {
    throw new Error(messages.undescribedHelpers(undescribed.map(({ name, place }) => `${name} in ${place}`)));
  }
  const text = sections.map(([title, helpers]) => `\n## ${title}\n\n${helpers.map(toLine).join('\n')}\n`);
  updateWrittenFile({
    root: project.root,
    file: FILE,
    content: TITLE + text.join(''),
    command: 'node scripts/helper-list.mjs',
  });
});

function listServerSources({ hasTests }) {
  const folders = ['helpers', 'database', 'middleware'].map((folder) => `server/src/${folder}`);
  return ['server/src/settings.ts', ...folders, ...(hasTests ? ['server/tests/support'] : [])];
}

function toLine({ signature, description, place, words }) {
  return `- \`${signature}\` ${description} \`${place}\` Words: ${words}`;
}

/** Reads every exported function, constant and class of the sources, in the order of file and name. */
function listHelpers(root, side, sources) {
  const files = sources.flatMap((source) => listFiles(root, source)).sort();
  const program = ts.createProgram(
    files.map((file) => path.join(root, file)),
    readCompilerOptions(path.join(root, side, 'tsconfig.json')),
  );
  const checker = program.getTypeChecker();
  return files.flatMap((file) => {
    const source = program.getSourceFile(path.join(root, file));
    const exported = checker.getSymbolAtLocation(source);
    if (!exported) return [];
    return checker
      .getExportsOfModule(exported)
      .filter((symbol) => symbol.flags & ts.SymbolFlags.Value && symbol.valueDeclaration?.getSourceFile() === source)
      .sort((first, second) => (first.name < second.name ? -1 : 1))
      .map((symbol) => describeHelper(checker, symbol, file));
  });
}

function listFiles(root, source) {
  if (source.endsWith('.ts')) return [source];
  if (!existsSync(path.join(root, source))) return [];
  return readdirSync(path.join(root, source), { recursive: true })
    .map((name) => name.replaceAll(path.sep, '/'))
    .filter((name) => /\.tsx?$/.test(name) && !NOT_SHARED.test(name))
    .map((name) => `${source}/${name}`);
}

function readCompilerOptions(file) {
  const host = { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} };
  return ts.getParsedCommandLineOfConfigFile(file, {}, host).options;
}

function describeHelper(checker, symbol, file) {
  const text = ts.displayPartsToString(symbol.getDocumentationComment(checker)).replace(/\s+/g, ' ').trim();
  const tag = symbol.getJsDocTags(checker).find(({ name }) => name === 'words');
  const words = ts
    .displayPartsToString(tag?.text)
    .split(',')
    .map((word) => word.trim())
    .filter(Boolean);
  return {
    name: symbol.name,
    signature: describeValue(checker, symbol),
    description: FIRST_SENTENCE.exec(text)?.[0] ?? text,
    place: file,
    words: words.join(', '),
    problem: text === '' || words.length < 2 || words.length > 5,
  };
}

/** Shows how a helper is used: name(inputs): output, or name.{parts} for one with several functions inside. */
function describeValue(checker, symbol) {
  const { name, valueDeclaration: declaration } = symbol;
  const type = checker.getTypeOfSymbol(symbol);
  const parts = listFunctionsInside(checker, declaration);
  if (parts.length > 0) return `${name}.{${parts.join(', ')}}`;
  if (declaration.type && ts.isVariableDeclaration(declaration)) {
    return `${name}: ${declaration.type.getText().replace(/\s+/g, ' ')}`;
  }
  const [signature] = type.getCallSignatures();
  if (signature) return name + checker.signatureToString(signature, declaration, NAME_FORMAT);
  if (!ts.isClassDeclaration(declaration)) return name;
  const [making] = type.getConstructSignatures();
  return `new ${name}${checker.signatureToString(making, declaration, NAME_FORMAT).replace(/: \w+$/, '')}`;
}

/** Gives the functions of an object such as `api`, and the static ones of a class. */
function listFunctionsInside(checker, declaration) {
  const { initializer } = declaration;
  const isObject = initializer && ts.isObjectLiteralExpression(initializer);
  if (!isObject && !ts.isClassDeclaration(declaration)) return [];
  const owner = isObject ? initializer : declaration;
  const type = isObject ? checker.getTypeAtLocation(initializer) : checker.getTypeOfSymbol(declaration.symbol);
  return type
    .getProperties()
    .filter((part) => part.valueDeclaration?.parent === owner)
    .filter((part) => checker.getTypeOfSymbol(part).getCallSignatures().length > 0)
    .map((part) => part.name);
}

async function listLibraryHelpers({ root, hasFrontend }) {
  const libraries = JSON.parse(readFileSync(new URL('./lib/library-helpers.json', import.meta.url), 'utf8'));
  const helpers = [];
  for (const [library, functions] of Object.entries(libraries)) {
    const isForFrontend = library === 'usehooks-ts';
    if (isForFrontend && !hasFrontend) continue;
    const { resolve } = createRequire(path.join(root, isForFrontend ? 'client' : 'server', 'package.json'));
    const exported = await import(pathToFileURL(resolve(library)));
    const unknown = Object.keys(functions).filter((name) => !(name in exported));
    if (unknown.length > 0) throw new Error(messages.unknownLibraryHelpers(library, unknown));
    for (const [name, { does, words }] of Object.entries(functions)) {
      helpers.push({ name, signature: name, description: does, place: `import { ${name} } from '${library}'`, words });
    }
  }
  return helpers;
}
