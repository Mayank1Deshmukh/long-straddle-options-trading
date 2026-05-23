import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Options Straddle Analyzer',
  description: 'Analyze Long Straddle options strategies using AI heuristics.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Sora:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased min-h-screen bg-navy-950 text-slate-200">
        {children}
      </body>
    </html>
  );
}