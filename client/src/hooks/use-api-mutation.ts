import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { isEqual } from 'es-toolkit';
import { useCallback, useRef } from 'react';
import { DOUBLE_CLICK_MS } from '@/constants/limits';
import type { ApiAnswer } from '@/helpers/api';
import { type ApiError, reportProblem } from '@/helpers/api-error';
import { createRequestKey } from '@/helpers/request-key';

export type Send<TInput, TData> = (input: TInput, request: { requestKey: string }) => Promise<ApiAnswer<TData>>;
type Options<TInput, TData> = {
  send: Send<TInput, TData>;
  /** What to reload after a save, for example [queryKeys.notes.all]. */
  refresh?: QueryKey[];
  onSuccess?: (answer: ApiAnswer<TData>, input: TInput) => void;
  /**
   * Shows a change before the response arrives. The function it returns runs at the end. Used by useOptimisticUpdate.
   */
  onStart?: (input: TInput) => Promise<OnEnd>;
};
type OnEnd = (isSaved: boolean) => void;
type Save<TInput> = { input: TInput; requestKey: string };
type Click<TInput, TData> = Save<TInput> & {
  time: number;
  state: 'running' | 'done' | 'failed';
  answer: Promise<ApiAnswer<TData>>;
};

/**
 * Saves, changes or deletes something. Double clicks and retries take effect only once, because each user action has
 * its own request key.
 * @words save, create, update, delete, post
 */
export function useApiMutation<TInput, TData>({ send, refresh = [], onSuccess, onStart }: Options<TInput, TData>) {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending, error, reset } = useMutation<
    ApiAnswer<TData>,
    ApiError,
    Save<TInput>,
    OnEnd | undefined
  >({
    mutationFn: ({ input, requestKey }) => send(input, { requestKey }),
    onMutate: ({ input }) => onStart?.(input),
    onSuccess: (answer, { input }, onEnd) => {
      onEnd?.(true);
      for (const queryKey of refresh) void queryClient.invalidateQueries({ queryKey });
      onSuccess?.(answer, input);
    },
    onError: (_error, _save, onEnd) => onEnd?.(false),
  });
  const save = useOneSavePerClick(mutateAsync);
  /** Like mutateAsync, but never throws. Failures end up in `error`. */
  const mutate = useCallback((input: TInput) => void save(input).catch(reportProblem), [save]);
  return { mutate, mutateAsync: save, isPending, error, reset };
}

function useOneSavePerClick<TInput, TData>(run: (save: Save<TInput>) => Promise<ApiAnswer<TData>>) {
  const lastClick = useRef<Click<TInput, TData> | null>(null);
  return useCallback(
    (input: TInput) => {
      const last = isEqual(lastClick.current?.input, input) ? lastClick.current : null;
      // A local server often responds before the second click, so the time between clicks counts too.
      if (last && (last.state === 'running' || Date.now() - last.time < DOUBLE_CLICK_MS)) return last.answer;
      // After a failure it isn't certain whether the change was saved. Reusing the key makes sure the server saves it
      // only once.
      const requestKey = last?.state === 'failed' ? last.requestKey : createRequestKey();
      const answer = run({ input, requestKey });
      const click: Click<TInput, TData> = { input, requestKey, time: Date.now(), state: 'running', answer };
      lastClick.current = click;
      answer.then(
        () => (click.state = 'done'),
        () => (click.state = 'failed'),
      );
      return answer;
    },
    [run],
  );
}
