import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Khaleque Winter Festival 2025',
  description: 'Register for the Khaleque Winter Festival — food, fun & festivities.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
