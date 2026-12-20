// expect: @typescript-eslint/no-unused-vars
export function double(value: number): number {
  const half = value / 2;
  return value * 2;
}
