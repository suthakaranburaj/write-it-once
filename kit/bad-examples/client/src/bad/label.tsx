// expect: jsx-a11y/label-has-associated-control
export function TitleLabel({ text }: { text: string }) {
  return <label>{text}</label>;
}
