// expect: no-eval, security/detect-eval-with-expression
export function calculate(text: string): string {
  return String(eval(text));
}
