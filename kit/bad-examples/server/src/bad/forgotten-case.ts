// expect: @typescript-eslint/switch-exhaustiveness-check
export function getPrice(size: 'small' | 'middle' | 'big'): number {
  let price = 0;
  switch (size) {
    case 'small':
      price = 10;
      break;
    case 'middle':
      price = 20;
      break;
  }
  return price;
}
