// expect: unused disable comment
export function isSame(first: string | null, second: string | null): boolean {
  // eslint-disable-next-line eqeqeq -- was needed once
  return first === second;
}
