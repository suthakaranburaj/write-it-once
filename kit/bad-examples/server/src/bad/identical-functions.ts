// expect: sonarjs/no-identical-functions
export function joinNames(names: string[]): string {
  const sorted = [...names].sort();
  const short = sorted.slice(0, 3);
  return short.join(', ');
}

export function joinTitles(names: string[]): string {
  const sorted = [...names].sort();
  const short = sorted.slice(0, 3);
  return short.join(', ');
}
