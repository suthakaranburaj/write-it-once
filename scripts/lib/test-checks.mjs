import path from 'node:path';
import { messages } from './messages.mjs';
import { runTool } from './run-tool.mjs';
import { listProblems } from './tool-checks.mjs';

/** Runs the tests of one side, and shows only those that fail. */
export async function checkTests({ root, database }, side, { getValue }) {
  // With MongoDB the tests bring a small database of their own.
  const canUseDatabase = database === 'mongodb' || getValue('TEST_DATABASE_URL') !== '';
  const isWithoutDatabase = side === 'server' && !canUseDatabase;
  const options = ['run', '--reporter=agent', '--passWithNoTests', ...(isWithoutDatabase ? ['--project', 'unit'] : [])];
  const result = await runTool('vitest', options, { cwd: path.join(root, side) });
  return {
    problems: listProblems('vitest', result),
    note: isWithoutDatabase ? messages.withoutTestDatabase : null,
  };
}
