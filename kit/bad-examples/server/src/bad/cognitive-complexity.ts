// expect: sonarjs/cognitive-complexity
export function countPairs(rows: number[][], limit: number): number {
  let total = 0;
  for (const row of rows) {
    if (row.length > limit) {
      if (limit > 1) total += 1;
    }
  }
  for (const row of rows) {
    if (row.length > limit) {
      if (limit > 2) total += 1;
    }
  }
  for (const row of rows) {
    if (row.length > limit) {
      if (limit > 3) total += 1;
    }
  }
  return total;
}
