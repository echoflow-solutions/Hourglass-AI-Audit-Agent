import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';

// Body font — neutral, very legible at small sizes.
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

// Display font for headlines + brand — heavy geometric sans with strong
// presence at large sizes. Closest free match to Hourglass AI's display face
// (Söhne-style). Variable instance gives smooth weight scaling.
const display = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: 'variable',
  variable: '--font-display',
  display: 'swap',
});

// JetBrains Mono replaces Space Mono — cleaner numerals at large display sizes
// and stays consistent with the modern feel of the display face.
const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: 'variable',
  variable: '--font-space-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AuditFlow · Autonomous AI Audit Agent',
  description:
    'AuditFlow interviews your team, maps every workflow, and delivers a prioritised automation roadmap. The same audit that takes consultants two weeks, done in hours.',
  keywords: [
    'AI audit',
    'process automation',
    'autonomous agent',
    'workflow mapping',
    'Hourglass AI',
  ],
  authors: [{ name: 'Bernard Adjei-Yeboah' }],
  openGraph: {
    title: 'AuditFlow · Autonomous AI Audit Agent',
    description:
      'Find where your team\'s time disappears. Automatically. Built for the Hourglass AI Agent Challenge.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${display.variable} ${mono.variable}`}
    >
      <body className="min-h-screen antialiased">
        {children}
        {/* Vercel observability — kicks in once enabled in the dashboard.
            Both packages are no-ops in dev and on non-Vercel hosts. */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
