// expect: sonarjs/no-nested-conditional
export function getSize(count: number): string {
  return count > 10 ? 'big' : count > 5 ? 'middle' : 'small';
}
