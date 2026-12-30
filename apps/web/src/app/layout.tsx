import './globals.css';
import { CartProvider } from '@/contexts/CartContext';
import { SitePreferencesProvider } from '@/components/preferences/SitePreferencesProvider';
import { SITE_PREFERENCES_KEY } from '@/lib/site-preferences';
import { MEMBER_AUTH_HINT_KEY } from '@/lib/memberAuth';

const preferenceBootstrap = `
  (() => {
    let theme = 'system';
    let motion = 'system';
    let language = 'en';
    let memberAuthenticated = false;

    try {
      const saved = window.localStorage.getItem(${JSON.stringify(SITE_PREFERENCES_KEY)});
      memberAuthenticated =
        window.localStorage.getItem(${JSON.stringify(MEMBER_AUTH_HINT_KEY)}) === 'true';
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
    root.dataset.memberAuthHint = memberAuthenticated ? 'true' : 'false';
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
        <script
          id="site-preferences-bootstrap"
          dangerouslySetInnerHTML={{ __html: preferenceBootstrap }}
        />
      </head>
      <body>
        <CartProvider>
          <SitePreferencesProvider>{children}</SitePreferencesProvider>
        </CartProvider>
      </body>
    </html>
  );
}
