import './globals.css';
import { SitePreferencesProvider } from '@/components/preferences/SitePreferencesProvider';
import { SITE_PREFERENCES_KEY } from '@/lib/site-preferences';
import Script from 'next/script';

const preferenceBootstrap = `
  (() => {
    let theme = 'system';
    let motion = 'system';
    let language = 'en';

    try {
      const saved = window.localStorage.getItem(${JSON.stringify(SITE_PREFERENCES_KEY)});
      if (saved) {
        const preferences = JSON.parse(saved);
        if (preferences && typeof preferences === 'object') {
          if (['system', 'light', 'dark'].includes(preferences.theme)) {
            theme = preferences.theme;
          }
          if (preferences.motion === 'reduce') {
            motion = 'reduce';
          }
          if (preferences.language === 'tl') {
            language = 'tl';
          }
        }
      }
    } catch (error) {
      console.error('Could not read saved site preferences before first paint:', error);
    }

    const root = document.documentElement;
    root.dataset.theme =
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
        ? 'dark'
        : 'light';
    root.dataset.reduceMotion =
      motion === 'reduce' ||
      (motion === 'system' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        ? 'true'
        : 'false';
    if (window.location.pathname === '/settings') {
      root.lang = language;
    }
  })();
`;

export const metadata = {
  title: 'Calsiter',
  description: 'Hello World',
  icons: {
    icon: '/logo.png?v=6ab0628a905f',
    shortcut: '/logo.png?v=6ab0628a905f',
    apple: '/logo.png?v=6ab0628a905f',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <Script id="site-preferences-bootstrap" strategy="beforeInteractive">
          {preferenceBootstrap}
        </Script>
      </head>
      <body>
        <SitePreferencesProvider>{children}</SitePreferencesProvider>
      </body>
    </html>
  );
}
