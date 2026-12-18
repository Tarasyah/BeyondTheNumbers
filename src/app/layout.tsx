// src/app/layout.tsx
import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';
import { CustomThemeProvider } from '@/components/custom-theme-provider';
import { Header } from '@/components/layout/header';
import { Toaster } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import {
  Inter,
  Cabin_Sketch,
  IM_Fell_Great_Primer,
  Fredericka_the_Great,
} from 'next/font/google';
import { StarsBackground } from '@/components/layout/stars-background';
import { BodyClassNameUpdater } from '@/components/layout/body-class-updater';
import { TabTransitionProvider } from '@/components/layout/tab-transition';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-inter',
});

const cabinSketch = Cabin_Sketch({
  subsets: ['latin'],
  weight: ['400'],
  display: 'swap',
  variable: '--font-cabin-sketch',
});

const imFell = IM_Fell_Great_Primer({
  subsets: ['latin'],
  weight: ['400'],
  display: 'swap',
  variable: '--font-im-fell',
});

const fredericka = Fredericka_the_Great({
  subsets: ['latin'],
  weight: ['400'],
  display: 'swap',
  variable: '--font-fredericka',
});

export const metadata: Metadata = {
  title: 'Beyond the Numbers',
  description: 'The Palestine Data & Memorial Project.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="view-transition" content="same-origin" />
      </head>
      <body
        className={cn(
          'font-sans antialiased overflow-x-hidden',
          inter.variable,
          cabinSketch.variable,
          imFell.variable,
          fredericka.variable
        )}
      >
        <CustomThemeProvider>
          <TabTransitionProvider>
            <BodyClassNameUpdater />
            <StarsBackground />
            <Header />
            <main className="flex-1 pt-20">{children}</main>
            <Toaster />
          </TabTransitionProvider>
        </CustomThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
