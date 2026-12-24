const TAGS = [
  'frontend',
  'no-frontend',
  'sql',
  'postgresql',
  'sqlite',
  'mongodb',
  'tests',
  'no-tests',
  'ml',
  'licence',
];
const TAGGED_LINE = new RegExp(`^\\[(${TAGS.join('|')})\\] (.*)$`);

/**
 * Fills in a template. Lines that start with `[tag] ` are kept only if the tag is active, and `{{word}}` is replaced by
 * the value of that name.
 */
export function fillTemplate(text, { tags, values }) {
  const lines = text.split('\n').flatMap((line) => {
    const [, tag, rest] = TAGGED_LINE.exec(line) ?? [];
    if (!tag) return [line];
    return tags.includes(tag) ? [rest] : [];
  });
  return lines.join('\n').replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (values[name] === undefined) throw new Error(`Missing value: ${name}`);
    return values[name];
  });
}
