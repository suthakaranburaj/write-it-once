// expect: jsx-a11y/alt-text
import Image from 'next/image';

export function Logo() {
  return <Image src="/logo.png" width={10} height={10} />;
}
