// expect: security/detect-child-process
import { exec } from 'node:child_process';

export function listFolder(folder: string): void {
  exec(`dir ${folder}`);
}
