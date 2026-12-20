// expect: @typescript-eslint/no-explicit-any
export function readTitle(note: { title: any }): string {
  return String(note.title);
}
