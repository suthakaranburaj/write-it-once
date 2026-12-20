// expect: @typescript-eslint/naming-convention
export function getLabel(pinned: boolean): string {
  return pinned ? 'Pinned' : 'Not pinned';
}
