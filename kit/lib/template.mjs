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
 * Fills a template. A line that starts with `[tag] ` stays only when the tag is chosen,
 * and `{{word}}` becomes the value with that name.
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
