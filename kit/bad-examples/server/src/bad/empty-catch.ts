// expect: no-empty
export function readNumber(text: string): number {
  let value = 0;
  try {
    value = Number(JSON.parse(text));
  } catch {}
  return value;
}
