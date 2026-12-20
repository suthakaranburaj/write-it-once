// expect: no-restricted-syntax
export function getPort(): number {
  return Number(process.env.PORT);
}
