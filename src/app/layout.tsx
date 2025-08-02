import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/shared/Providers'; // Import the new Providers component
import { cn } from '@/lib/utils';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'LuckyDraw Manager',
  description: 'Plataforma para gestionar y participar en sorteos de números en tiempo real.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={cn(inter.variable, "antialiased")}>
        <Providers> {/* Use the new Providers component */}
          {children}
        </Providers>
      </body>
    </html>
  );
}
