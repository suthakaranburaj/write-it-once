// expect: no-restricted-syntax
export function showText(element: HTMLElement, text: string): void {
  element.innerHTML = text;
}
