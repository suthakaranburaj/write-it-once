import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Providers } from '@/app/providers';
import { messages } from '@/messages/messages';

export const metadata: Metadata = {
  title: messages.common.projectName,
  description: messages.common.projectDescription,
  // Says that there is no icon yet, because each visit would show an error. Delete this line when you add app/icon.png.
  icons: { icon: 'data:,' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
