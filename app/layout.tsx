import type { Metadata } from 'next';
import { Inter, IBM_Plex_Sans_Arabic, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-plex-arabic',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Syria Humanitarian Intelligence Platform',
  description:
    'Map-first humanitarian command center with JIAF severity analysis, 4W matrices, pipeline observability, alerts, and bilingual English/Arabic RTL support. Synthetic demo data only.',
  openGraph: {
    title: 'Syria Humanitarian Intelligence Platform',
    description:
      'Map-first humanitarian command center with JIAF severity analysis, 4W matrices, pipeline observability, alerts, and bilingual English/Arabic RTL support.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Syria Humanitarian Intelligence Platform',
    description:
      'Map-first humanitarian command center with JIAF severity analysis, 4W matrices, pipeline observability, alerts, and bilingual English/Arabic RTL support.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${inter.variable} ${ibmPlexArabic.variable} ${jetbrainsMono.variable} dark`}
      suppressHydrationWarning
    >
      <body
        className="bg-[#070B12] text-slate-100 antialiased selection:bg-cyan-400/25 selection:text-cyan-100"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
