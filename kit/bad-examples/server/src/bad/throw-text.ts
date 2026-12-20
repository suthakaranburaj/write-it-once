// expect: @typescript-eslint/only-throw-error
export function stopHere(): never {
  throw 'This is only a text.';
}
