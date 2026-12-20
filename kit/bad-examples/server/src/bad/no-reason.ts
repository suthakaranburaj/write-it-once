// expect: @eslint-community/eslint-comments/require-description
export function isSame(first: string | null, second: string | null): boolean {
  // eslint-disable-next-line eqeqeq
  return first == second;
}
