// expect: react-hooks/rules-of-hooks
import { useState } from 'react';

export function useMaybe(isOn: boolean): string {
  if (!isOn) return '';
  const [text] = useState('on');
  return text;
}
