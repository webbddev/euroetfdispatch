import type { Metadata } from 'next';
import { Fraunces, Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import { ThemeProvider } from '@/components/theme-provider';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  weight: ['400', '500', '600', '700'],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  weight: ['400', '500', '600', '700'],
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  variable: '--font-plex-mono',
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'EuroETF Dispatch — Moldova Investor Briefing',
  description:
    'YouTube channel extractor and weekly European ETF news digest tailored for beginner investors in Moldova.',
  openGraph: {
    title: 'EuroETF Dispatch — Moldova Investor Briefing',
    description:
      'YouTube channel extractor and weekly European ETF news digest tailored for beginner investors in Moldova.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EuroETF Dispatch — Moldova Investor Briefing',
    description:
      'YouTube channel extractor and weekly European ETF news digest tailored for beginner investors in Moldova.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fraunces.variable} ${jakarta.variable} ${plexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-background text-foreground selection:bg-[#14532D]/15 dark:selection:bg-[#4ADE80]/20"
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
