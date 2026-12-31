import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { ConsentProvider } from '@/components/analytics/consent-provider'
import { SkipLink } from '@/components/skip-link'
import { ThemeProvider } from '@/components/theme-provider'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
  title: {
    default: `${SITE_NAME} — Norway Through Food`,
    template: `%s — ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Norway Through Food`,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: '/images/hero-fjord.webp',
        width: 1600,
        height: 1067,
        alt: 'A Norwegian fjord at golden hour',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — Norway Through Food`,
    description: SITE_DESCRIPTION,
    images: ['/images/hero-fjord.webp'],
  },
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f5f0' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1622' },
  ],
}

const themeScript = `
(function() {
  try {
    var stored = localStorage.getItem('nordisk-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = stored ? stored === 'dark' : prefersDark;
    if (isDark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`

const serviceWorkerRegistrationScript = `
if ('serviceWorker' in navigator && window.isSecureContext) {
  var registerServiceWorker = function () {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {
      // Installability must never make the reading experience fail if a browser
      // or privacy setting refuses service workers.
    });
  };

  // An afterInteractive script can run either before or after the load event.
  // Register immediately in the latter case so the worker is never skipped.
  if (document.readyState === 'complete') registerServiceWorker();
  else window.addEventListener('load', registerServiceWorker, { once: true });
}
`

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className="bg-background"
      suppressHydrationWarning
    >
      <head>
        <meta name="indexnow-key" content="cc2f50643f5c959fc590b5d05e648155" />
        <link rel="alternate" type="application/json" href="/data/page-facts.json" />
      </head>
      <body className="font-sans antialiased">
        <Script id="theme-bootstrap" strategy="beforeInteractive">
          {themeScript}
        </Script>
        {process.env.NODE_ENV === 'production' && (
          <Script id="service-worker-registration" strategy="afterInteractive">
            {serviceWorkerRegistrationScript}
          </Script>
        )}
        <ConsentProvider>
          <div id="site-shell">
            <SkipLink />
            <ThemeProvider>{children}</ThemeProvider>
          </div>
        </ConsentProvider>
      </body>
    </html>
  )
}
