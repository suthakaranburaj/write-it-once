// expect: sonarjs/slow-regex
export function isWord(text: string): boolean {
  return /^(\w+\s?)*$/.test(text);
}
