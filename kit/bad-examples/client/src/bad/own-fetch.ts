// expect: no-restricted-globals
export async function isThere(address: string): Promise<boolean> {
  const { ok } = await fetch(address);
  return ok;
}
