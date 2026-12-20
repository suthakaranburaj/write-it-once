import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Asks the user before something that can't be undone. Show `question` in a dialog and give its buttons `answer`.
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

  /** Gives true for yes. A question that nobody answered counts as no. */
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
