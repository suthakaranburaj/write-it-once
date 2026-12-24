import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Asks the user before something irreversible. Show `question` in a dialog and connect its buttons to `answer`.
 * @words ask, delete, dialog, sure
 */
export function useConfirm() {
  const [question, setQuestion] = useState<string | null>(null);
  const giveAnswer = useRef<((isYes: boolean) => void) | null>(null);

  const answer = useCallback((isYes: boolean): void => {
    giveAnswer.current?.(isYes);
    giveAnswer.current = null;
    setQuestion(null);
  }, []);

  /** Resolves to true for yes. A question that was never answered counts as no. */
  const ask = useCallback((text: string): Promise<boolean> => {
    giveAnswer.current?.(false);
    setQuestion(text);
    return new Promise((resolve) => {
      giveAnswer.current = resolve;
    });
  }, []);

  useEffect(() => () => giveAnswer.current?.(false), []);
  return { question, ask, answer };
}
