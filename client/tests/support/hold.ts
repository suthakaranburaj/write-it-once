/**
 * Creates a promise that stays pending until the test calls `finish`, for example to simulate a slow response.
 * @words wait, slow, later, promise
 */
export function hold<T>() {
  let finish: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => {
    finish = resolve;
  });
  return { promise, finish };
}
