// expect: @typescript-eslint/ban-ts-comment
export function addOne(value: number): number {
  // @ts-ignore
  return value + 1;
}
