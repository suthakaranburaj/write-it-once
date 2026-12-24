import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import type { ApiAnswer } from '@/helpers/api';
import { ApiError, type FieldProblem } from '@/helpers/api-error';
import { useApiForm } from '@/hooks/use-api-form';
import { messages } from '@/messages/messages';
import { hold } from '@tests/support/hold';

type Values = { title: string; address: { line1: string }; tags: string };
type Answer = ApiAnswer<{ id: string }>;

const answer: Answer = { data: { id: '1' }, message: 'Note saved.', meta: null };
const save = vi.fn<(values: Values) => Promise<Answer>>();
const onSaved = vi.fn();

function TestForm() {
  const form = useApiForm<Values, { id: string }>({
    defaultValues: { title: '', address: { line1: '' }, tags: '' },
    save,
    onSaved,
  });
  return (
    <form
      onSubmit={(event) => void form.submit(event)}
      onReset={() => {
        form.reset();
      }}
    >
      <input aria-label="title" {...form.register('title', { maxLength: 5 })} />
      <input aria-label="line1" {...form.register('address.line1')} />
      <input aria-label="tags" {...form.register('tags')} />
      <button type="submit">Save</button>
      <output>{JSON.stringify([form.errors, form.formError])}</output>
      <p>{`${form.isSaving ? 'saving' : 'idle'}, ${form.hasChanges ? 'changed' : 'unchanged'}`}</p>
      <button type="reset">Reset</button>
    </form>
  );
}

const readProblems = () =>
  JSON.parse(screen.getByRole('status').textContent) as [Record<string, string>, string | null];
const type = (field: string, value: string) => fireEvent.input(screen.getByLabelText(field), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const refuse = (errors: FieldProblem[], message = 'Please check the marked fields.') =>
  save.mockRejectedValueOnce(new ApiError(message, { statusCode: 422, errors }));

beforeEach(() => {
  save.mockResolvedValue(answer);
});

it('saves what the user typed', async () => {
  render(<TestForm />);
  screen.getByText('idle, unchanged');
  type('title', 'Milk');
  await screen.findByText('idle, changed');
  click('Save');
  await screen.findByText('idle, unchanged');
  expect(save).toHaveBeenCalledExactlyOnceWith({ title: 'Milk', address: { line1: '' }, tags: '' });
  expect(onSaved).toHaveBeenCalledExactlyOnceWith(answer);
});

it('puts the server error on its field and the focus on the first wrong field', async () => {
  // The server names them in another order than the page shows them.
  refuse([
    { field: 'address.line1', message: 'This is required.' },
    { field: 'title', message: 'This is taken.' },
    { field: 'title', message: 'A second problem.' },
    { field: 'tags.0', message: 'This is too long.' },
  ]);
  render(<TestForm />);
  click('Save');
  await waitFor(() => {
    expect(readProblems()).toEqual([
      { title: 'This is taken.', 'address.line1': 'This is required.', tags: 'This is too long.' },
      null,
    ]);
  });
  expect(document.activeElement).toBe(screen.getByLabelText('title'));
});

it('puts an error for a field the form does not have into formError', async () => {
  refuse([
    { field: 'dueDate', message: 'This is required.' },
    { field: 'title', message: 'This is taken.' },
  ]);
  render(<TestForm />);
  click('Save');
  await waitFor(() => {
    expect(readProblems()).toEqual([{ title: 'This is taken.' }, 'dueDate: This is required.']);
  });
});

it('keeps what the user typed when saving fails', async () => {
  save.mockRejectedValueOnce(new ApiError(messages.common.serverNotAnswering));
  render(<TestForm />);
  type('title', 'Milk');
  click('Save');
  await waitFor(() => {
    expect(readProblems()).toEqual([{}, messages.common.serverNotAnswering]);
  });
  expect(screen.getByLabelText<HTMLInputElement>('title').value).toBe('Milk');
  screen.getByText('idle, changed');
  expect(onSaved).not.toHaveBeenCalled();
  click('Save');
  await screen.findByText('idle, unchanged');
  expect(readProblems()).toEqual([{}, null]);
});

it('does not save twice on a double click', async () => {
  render(<TestForm />);
  type('title', 'Milk');
  click('Save');
  click('Save');
  await waitFor(() => {
    expect(onSaved).toHaveBeenCalled();
  });
  click('Save');
  await screen.findByText('idle, unchanged');
  expect(save).toHaveBeenCalledTimes(1);
  expect(onSaved).toHaveBeenCalledTimes(1);
});

it('keeps what the user types while it saves', async () => {
  const { promise, finish } = hold<Answer>();
  save.mockReturnValueOnce(promise);
  render(<TestForm />);
  type('title', 'Milk');
  click('Save');
  await screen.findByText('saving, changed');
  type('title', 'Bread');
  await act(async () => {
    finish(answer);
    await promise;
  });
  await screen.findByText('idle, changed');
  expect(screen.getByLabelText<HTMLInputElement>('title').value).toBe('Bread');
});

it('also shows a problem that the form itself finds, and reset clears everything', async () => {
  render(<TestForm />);
  type('title', 'Too long');
  click('Save');
  await waitFor(() => {
    expect(readProblems()).toEqual([{ title: messages.common.checkField }, null]);
  });
  expect(save).not.toHaveBeenCalled();
  click('Reset');
  await screen.findByText('idle, unchanged');
  expect(readProblems()).toEqual([{}, null]);
  expect(screen.getByLabelText<HTMLInputElement>('title').value).toBe('');
});

it('sets no state after the page is gone', async () => {
  const problems = vi.spyOn(console, 'error');
  const { promise, finish } = hold<Answer>();
  save.mockReturnValueOnce(promise);
  const { unmount } = render(<TestForm />);
  click('Save');
  await screen.findByText('saving, unchanged');
  unmount();
  finish(answer);
  await promise;
  await Promise.resolve();
  expect(onSaved).not.toHaveBeenCalled();
  expect(problems).not.toHaveBeenCalled();
});
