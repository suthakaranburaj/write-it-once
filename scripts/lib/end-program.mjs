import { once } from 'node:events';

/** Asks a program to end, waits for that, and ends it when it takes too long. */
export async function endProgram(program, ask, waitMs) {
  if (!program || program.exitCode !== null || program.signalCode !== null) return;
  const ended = once(program, 'exit');
  const timer = setTimeout(() => program.kill('SIGKILL'), waitMs);
  ask(program);
  await ended;
  clearTimeout(timer);
}
