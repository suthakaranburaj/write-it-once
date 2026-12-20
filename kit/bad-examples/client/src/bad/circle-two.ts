// expect: import/no-cycle
import { countTwice } from '@/bad/circle-one';

export function countDown(value: number): number {
  return countTwice(value - 2);
}
