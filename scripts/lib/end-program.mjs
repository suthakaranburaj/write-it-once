import { once } from 'node:events';

/** Checks whether a process with this id is running. It may not be the one that had the id before. */
export function isProcessAlive(pid) {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
}

/** Asks a process to exit, waits for it, and kills it if that takes too long. */
export async function endProgram(program, ask, waitMs) {
  if (!program || program.exitCode !== null || program.signalCode !== null) return;
  const ended = once(program, 'exit');
  const timer = setTimeout(() => program.kill('SIGKILL'), waitMs);
  ask(program);
  await ended;
  clearTimeout(timer);
}
