// expect: @eslint-community/eslint-comments/no-unlimited-disable
export function isSame(first: string | null, second: string | null): boolean {
  // eslint-disable-next-line -- the example needs it
  return first == second;
}
