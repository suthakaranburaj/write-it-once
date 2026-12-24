export const helperMessages = {
  wrongAmount: (decimals: number) =>
    decimals > 0
      ? `Please enter an amount such as ${(199).toFixed(decimals)}, without a comma.`
      : 'Please enter a whole amount such as 199, without a comma.',
  wrongCents: (cents: number) => `${cents} is not a whole number of cents.`,
  wrongRow: (line: number) => `Line ${line} does not have the same number of cells as the first line.`,
  wrongQuotes: (line: number) => `Line ${line} has a quote (") in the wrong place, or one that is never closed.`,
  outsideService: {
    timeout: (address: string) => `${address} took too long to respond.`,
    status: (address: string, detail: string) => `${address} responded with status ${detail}.`,
    not_json: (address: string) => `${address} did not respond with JSON.`,
    wrong_shape: (address: string, detail: string) => `The response from ${address} has unexpected fields: ${detail}.`,
    network: (address: string) => `${address} cannot be reached.`,
    redirect: (address: string) => `${address} redirects to another URL, which is not allowed here.`,
  },
} as const;
