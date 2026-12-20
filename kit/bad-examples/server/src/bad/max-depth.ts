// expect: max-depth
export function isDeep(a: number, b: number): boolean {
  if (a > 1) {
    if (b > 1) {
      if (a > b) {
        if (a > 10) return true;
      }
    }
  }
  return false;
}
