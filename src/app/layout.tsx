import type { Metadata, Viewport } from 'next';
import './globals.css';

// Every page shows live settings (contact details, logo) and content from the database, so none is frozen at build time.
// This also lets the site be built on a machine with no database, e.g. inside Docker.
export const dynamic = 'force-dynamic';

const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
const site = 'Marine Consultancy Services';
const description = 'Discover and compare Merchant Navy training institutes and courses, find offshore and onshore maritime jobs, and register your vessel, all in one place across India.';

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: { default: `${site}: maritime courses, jobs and ship registration`, template: `%s | ${site}` },
  description,
  applicationName: site,
  openGraph: { type: 'website', siteName: site, locale: 'en_IN', title: site, description, images: ['https://images.unsplash.com/photo-1605745341112-85968b19335b?auto=format&fit=crop&w=1200&h=630&q=72'] },
  twitter: { card: 'summary_large_image' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: '#071D35' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
