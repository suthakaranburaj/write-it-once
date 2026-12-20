import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { isEqual } from 'es-toolkit';
import { useCallback, useRef } from 'react';
import { DOUBLE_CLICK_MS } from '@/constants/limits';
import type { ApiAnswer } from '@/helpers/api';
import { type ApiError, mayWorkLater, reportProblem } from '@/helpers/api-error';
import { createRequestKey } from '@/helpers/request-key';

export type Send<TInput, TData> = (input: TInput, request: { requestKey: string }) => Promise<ApiAnswer<TData>>;
type Options<TInput, TData> = {
  send: Send<TInput, TData>;
  /** What has to load again after a save, for example [queryKeys.notes.all]. */
  refresh?: QueryKey[];
  onSuccess?: (answer: ApiAnswer<TData>, input: TInput) => void;
  /** Shows something before the answer is there, and gives back how to undo it. useOptimisticUpdate uses it. */
  onStart?: (input: TInput) => Promise<() => void>;
};
type Save<TInput> = { input: TInput; requestKey: string };
type Click<TInput, TData> = Save<TInput> & {
  time: number;
  state: 'running' | 'done' | 'unclear';
  answer: Promise<ApiAnswer<TData>>;
};

/**
 * Saves, changes or deletes something. A double click or a repeated request saves it once, because each thing the user
 * does has one request key.
 * @words save, create, update, delete, post
 */
export function useApiMutation<TInput, TData>({ send, refresh = [], onSuccess, onStart }: Options<TInput, TData>) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending, error, reset } = useMutation<
    ApiAnswer<TData>,
    ApiError,
    Save<TInput>,
    (() => void) | undefined
  >({
    mutationFn: ({ input, requestKey }) => send(input, { requestKey }),
    onMutate: ({ input }) => onStart?.(input),
    onSuccess: (answer, { input }) => {
      for (const queryKey of refresh) void queryClient.invalidateQueries({ queryKey });
      onSuccess?.(answer, input);
    },
    onError: (_error, _save, undo) => undo?.(),
  });
  const save = useOneSavePerClick(mutateAsync);
  /** Like mutateAsync, but it never throws. A failure is in `error`. */
  const mutate = useCallback((input: TInput) => void save(input).catch(reportProblem), [save]);
  return { mutate, mutateAsync: save, isPending, error, reset };
}

function useOneSavePerClick<TInput, TData>(run: (save: Save<TInput>) => Promise<ApiAnswer<TData>>) {
  const lastClick = useRef<Click<TInput, TData> | null>(null);
  return useCallback(
    (input: TInput) => {
      const last = isEqual(lastClick.current?.input, input) ? lastClick.current : null;
      // A server on the same computer often answers before the second click, so the time counts too.
      if (last && (last.state === 'running' || Date.now() - last.time < DOUBLE_CLICK_MS)) return last.answer;
      // Nobody knows whether the last try was saved. With the same key the server saves it once.
      const requestKey = last?.state === 'unclear' ? last.requestKey : createRequestKey();
      const answer = run({ input, requestKey });
      const click: Click<TInput, TData> = { input, requestKey, time: Date.now(), state: 'running', answer };
      lastClick.current = click;
      answer.then(
        () => (click.state = 'done'),
        (error: unknown) => (click.state = mayWorkLater(error) ? 'unclear' : 'done'),
      );
      return answer;
    },
    [run],
  );
}
