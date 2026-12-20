/**
 * Makes a promise that waits until the test calls `finish`, for example for an answer that takes a while.
 * @words wait, slow, later, promise
 */
export function hold<T>() {
  let finish: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => {
    finish = resolve;
  });
  return { promise, finish };
}
