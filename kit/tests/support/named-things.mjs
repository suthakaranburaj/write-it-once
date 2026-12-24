import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { KIT_AGENTS, KIT_SKILLS } from '../../../scripts/lib/kit-ai-files.mjs';
import { messages } from '../../../scripts/lib/messages.mjs';

// Created later by a script or a skill, so they don't exist at the start.
const WRITTEN_LATER = [
  'client/src/types/api.ts',
  'docs/helpers.md',
  'docs/review-input.md',
  'docs/handoff.md',
  'docs/report.md',
  '.env',
];
// Component folders are created by the user, the others by tools.
const MADE_LATER = /^(?:client\/src\/)?components\/|^(?:node_modules|\.run|\.playwright-cli)\//;
const PLACES = ['', 'server', 'server/src', 'server/src/modules/notes', 'client', 'client/src', 'client/src/api'];
const SOURCES = ['server', 'client', 'scripts', 'package.json', 'kit.config.json', 'playwright.config.ts', 'e2e'];
const frontendPackage = new URL('../../base/root-frontend/package.part.json', import.meta.url);
const CLI_VERSION = JSON.parse(readFileSync(frontendPackage, 'utf8')).devDependencies['@playwright/cli'];
const USAGES = { 'start.mjs': messages.startUsage(''), 'check.mjs': messages.checkUsage('') };
const PLAYWRIGHT_COMMANDS =
  /^(?:open|goto|snapshot|click|fill|press|select|check|hover|reload|resize|screenshot|console|requests|eval|close)\b/;

/**
 * Finds names in `...` that don't exist in the project: files, commands, skills and identifiers. Code blocks with
 * commands are checked line by line. `known` lists words that don't refer to anything in the project, such as an
 * example of a bad name.
 */
export function createNameChecker(project) {
  const read = (file) => readFileSync(path.join(project, file), 'utf8');
  const has = (file) => existsSync(path.join(project, file));
  const code = SOURCES.filter(has).flatMap(readAll).join('\n');

  function readAll(place) {
    if (!/^[^.]+$/.test(place)) return [read(place)];
    return readdirSync(path.join(project, place), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => readFileSync(path.join(entry.parentPath, entry.name), 'utf8'));
  }
  const hasScript = (name, side) => Boolean(JSON.parse(read(path.join(side, 'package.json'))).scripts?.[name]);

  function isKnownCommand(text) {
    const [program, first, ...rest] = text.split(' ');
    if (program === 'node') {
      const options = rest.filter((word) => word.startsWith('--'));
      return has(first) && options.every((option) => (USAGES[path.basename(first)] ?? read(first)).includes(option));
    }
    if (program === 'npm') {
      const side = rest.includes('-w') ? rest[rest.indexOf('-w') + 1] : '.';
      return ['install', 'ci'].includes(first) || (has(side) && hasScript(first === 'run' ? rest[0] : first, side));
    }
    if (program === 'npx' && first.startsWith('@playwright/cli@')) return first.endsWith(`@${CLI_VERSION}`);
    if (program === 'npx' && first === 'playwright-cli') {
      return read('package.json').includes('"@playwright/cli"') && PLAYWRIGHT_COMMANDS.test(rest.join(' '));
    }
    if (program === 'npx' && first === 'prisma') return read('server/package.json').includes('"prisma"');
    if (program === 'npx' && first === 'playwright') return read('package.json').includes('"@playwright/test"');
    return ['git', 'grep', 'curl'].includes(program);
  }

  function hasPath(name, folder) {
    // An API path, not a file.
    if (name.startsWith('/')) return true;
    if (WRITTEN_LATER.includes(name) || MADE_LATER.test(name)) return true;
    const plain = name.replaceAll('<feature>', 'notes');
    const [, start, inside, end] = /^(.*)\{(.+)\}(.*)$/.exec(plain) ?? [];
    const names = inside ? inside.split(',').map((part) => start + part + end) : [plain];
    return names.every((one) => [folder, ...PLACES].some((place) => has(path.join(place, one))));
  }

  function isKnown(name, folder) {
    if (/^(?:node|npm|npx|git|grep|curl) /.test(name)) return isKnownCommand(name);
    if ([...KIT_SKILLS, ...KIT_AGENTS].includes(name)) {
      return has(`.agents/skills/${name}/SKILL.md`) || has(`.agents/agents/${name}.md`);
    }
    if (/^[\w.@{},<>-]*\/|^[\w.-]*\.(?:md|tsx?|mjs|json|env|prisma)$|^\.\w+/.test(name)) return hasPath(name, folder);
    const words = name.match(/[\w$-]{2,}/g) ?? [];
    return words.length > 0 && words.every((word) => code.includes(word));
  }

  return {
    /**
     * `folder` is where the text itself lives, relative to the project, because a skill refers to the files next to it.
     */
    findUnknown(text, { folder = '', known = [] } = {}) {
      const withoutBlocks = text.replace(/^```[^]*?^```$/gm, '');
      const names = [...withoutBlocks.matchAll(/`([^`\n]+)`/g)].map(([, name]) => name);
      const commands = [...text.matchAll(/^```bash\n([^]*?)^```$/gm)]
        .flatMap(([, lines]) => lines.split('\n'))
        .filter((line) => line && !line.startsWith('#') && !known.some((word) => line.startsWith(`${word} `)));
      return [
        ...[...new Set(names)].filter((name) => !known.includes(name) && !isKnown(name, folder)),
        ...commands.filter((line) => !isKnownCommand(line)),
      ];
    },
  };
}
