import { isEqual } from 'es-toolkit';
import { useCallback, useRef, useState } from 'react';
import { DOUBLE_CLICK_MS } from '@/constants/limits';
import { reportProblem } from '@/helpers/api-error';

type Click = { inputs: unknown[]; time: number };

/**
 * Runs something that takes a while, such as a copy or a download, and says whether it runs and what went wrong. A
 * double click runs it once. After an error, and for a click that does not count, run gives undefined.
 * @words loading, button, click, busy, error
 */
export function useAsyncAction<TInputs extends unknown[], TResult>(action: (...inputs: TInputs) => Promise<TResult>) {
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isBusy = useRef(false);
  const lastSuccess = useRef<Click | null>(null);

  const run = useCallback(
    async (...inputs: TInputs): Promise<TResult | undefined> => {
      if (isBusy.current || isDoubleClick(lastSuccess.current, inputs)) return undefined;
      const time = Date.now();
      isBusy.current = true;
      setIsRunning(true);
      setError(null);
      try {
        const result = await action(...inputs);
        lastSuccess.current = { inputs, time };
        return result;
      } catch (problem) {
        setError(reportProblem(problem));
        return undefined;
      } finally {
        isBusy.current = false;
        setIsRunning(false);
      }
    },
    [action],
  );
  return { run, isRunning, error };
}

function isDoubleClick(last: Click | null, inputs: unknown[]): boolean {
  return last !== null && Date.now() - last.time < DOUBLE_CLICK_MS && isEqual(last.inputs, inputs);
}
