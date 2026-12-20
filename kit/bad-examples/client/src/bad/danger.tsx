// expect: react/no-danger
export function RawText({ text }: { text: string }) {
  return <p dangerouslySetInnerHTML={{ __html: text }} />;
}
