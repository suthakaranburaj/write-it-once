// expect: import/no-cycle
import { countDown } from '@/bad/circle-two';

export function countTwice(value: number): number {
  return value > 0 ? countDown(value) : 0;
}
