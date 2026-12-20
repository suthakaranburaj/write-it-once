// expect: import/no-mutable-exports
export let visitors = 0;

export function addVisitor(): void {
  visitors += 1;
}
