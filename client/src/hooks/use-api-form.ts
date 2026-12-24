import { type BaseSyntheticEvent, useCallback, useState } from 'react';
import {
  type DefaultValues,
  type FieldError,
  type FieldValues,
  get,
  type Path,
  useForm,
  type UseFormReturn,
} from 'react-hook-form';
import { useIsMounted } from 'usehooks-ts';
import type { ApiAnswer } from '@/helpers/api';
import { ApiError, type FieldProblem, getErrorMessage } from '@/helpers/api-error';
import { useAsyncAction } from '@/hooks/use-async-action';
import { messages } from '@/messages/messages';

type Options<TValues extends FieldValues, TData> = {
  defaultValues: DefaultValues<TValues>;
  /** For example mutateAsync from useApiMutation. */
  save: (values: TValues) => Promise<ApiAnswer<TData>>;
  /** Called after a successful save, unless the user has left the page in the meantime. */
  onSaved?: (answer: ApiAnswer<TData>) => void;
};

/**
 * Manages a form: its values, saving, and server errors next to the right fields. Show formError above the form, for
 * errors that belong to no field.
 * @words form, input, validation, submit, field
 */
export function useApiForm<TValues extends FieldValues, TData>(options: Options<TValues, TData>) {
  const { defaultValues, save, onSaved } = options;
  const form = useForm<TValues>({ defaultValues });
  const [formError, setFormError] = useState<string | null>(null);
  const isOnPage = useIsMounted();

  const { run, isRunning } = useAsyncAction(async (values: TValues) => {
    setFormError(null);
    try {
      const answer = await save(values);
      form.resetDefaultValues(values);
      if (isOnPage()) onSaved?.(answer);
    } catch (error) {
      setFormError(showProblems(form, error));
      throw error;
    }
  });
  const reset = useCallback(
    (values?: TValues) => {
      form.reset(values);
      setFormError(null);
    },
    [form],
  );
  return {
    register: form.register,
    control: form.control,
    submit: (event?: BaseSyntheticEvent): Promise<void> => form.handleSubmit((values) => run(values))(event),
    errors: readErrors(form),
    formError,
    isSaving: isRunning,
    hasChanges: form.formState.isDirty,
    reset,
  };
}

/** The fields on the page, in the order they appear. */
const listFields = <T extends FieldValues>(form: UseFormReturn<T>) => [...form.control._names.mount] as Path<T>[];

function readErrors<T extends FieldValues>(form: UseFormReturn<T>): Record<string, string> {
  const { errors } = form.formState;
  const entries = listFields(form).flatMap((field) => {
    const error = get<typeof errors, FieldError | undefined>(errors, field);
    return error ? [[field, error.message || messages.common.checkField]] : [];
  });
  return Object.fromEntries(entries) as Record<string, string>;
}

/** Attaches each problem to its field, and returns the message for problems that belong to no field. */
function showProblems<T extends FieldValues>(form: UseFormReturn<T>, error: unknown): string | null {
  const problems = error instanceof ApiError ? error.errors : [];
  if (problems.length === 0) return getErrorMessage(error);
  const fields = listFields(form);
  // A problem with tags.0 belongs to the field tags.
  const isAbout = (field: string, problem: FieldProblem) => `${problem.field}.`.startsWith(`${field}.`);
  const wrongFields = fields.filter((field) => {
    const problem = problems.find((one) => isAbout(field, one));
    if (problem) form.setError(field, { type: 'server', message: problem.message });
    return problem !== undefined;
  });
  if (wrongFields[0]) form.setFocus(wrongFields[0]);
  const others = problems.filter((problem) => !fields.some((field) => isAbout(field, problem)));
  return others.map(({ field, message }) => `${field}: ${message}`).join(' ') || null;
}
