// expect: TS7029
export function getPrice(size: number): number {
  let price = 0;
  switch (size) {
    case 1:
      price += 10;
    default:
      price += 1;
  }
  return price;
}
