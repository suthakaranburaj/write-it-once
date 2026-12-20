import { messages } from './messages.mjs';

const CODE = /^(?:server|client|scripts|e2e)\/.*\.(?:[cm]?[jt]s|[jt]sx)$/;
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// [noteId], (shop), @side, _parts and (.)photo have a meaning in Next.js.
const NEXT_FOLDER = /^[[(@_]/;

/** Finds code files whose name doesn't say what they are in the way of this project. Gives one line for each. */
export function findWrongNames(files) {
  return files.filter((file) => CODE.test(file)).flatMap((file) => describeProblem(file) ?? []);
}

function describeProblem(file) {
  const folders = file.split('/');
  const name = folders.pop();
  const isKebab = name.split('.').every((part) => KEBAB.test(part));
  if (!isKebab) return messages.names.notKebab(file, toKebab(name));
  const wrongFolder = folders.find((folder) => !KEBAB.test(folder) && !NEXT_FOLDER.test(folder));
  if (wrongFolder) return messages.names.notKebab(file, `${toKebab(wrongFolder)}/`);
  if (/^client\/src\//.test(file) && /^index\./.test(name)) return messages.names.index(file);
  const [, feature] = /^server\/src\/modules\/([^/]+)\//.exec(file) ?? [];
  if (feature && !name.startsWith(feature) && name !== 'index.ts') return messages.names.otherFeature(file, feature);
  return null;
}

const toKebab = (name) =>
  name
    // Ü becomes U.
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9.]+/g, '-')
    .toLowerCase();
