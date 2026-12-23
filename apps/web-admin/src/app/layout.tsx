import type { Metadata } from "next";
import { Geist, Geist_Mono, Poppins } from "next/font/google";
import Image from "next/image";
import { Suspense } from "react";
import { InstantLoadingController } from "@/components/loading";
import { FontAwesomeLoader } from "@/components/FontAwesomeLoader";
import { getServerToken, getServerUser } from "@/app/actions/auth";
import { Providers } from "@/app/providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["700"],
});

export const metadata: Metadata = {
  title: "Calsiter Admin Dashboard",
  description: "Admin dashboard for managing the Calsiter platform",
  keywords: "admin dashboard, platform management, user management, Calsiter",
  authors: [{ name: "Calsiter Admin Team" }],
  robots: "noindex, nofollow",
  icons: {
    icon: [{ url: "/favicon.png?v=2", type: "image/png" }],
    apple: [{ url: "/logo.png?v=2", type: "image/png" }],
  },
  openGraph: {
    title: "Calsiter Admin Dashboard",
    description: "Admin dashboard for managing the Calsiter platform.",
    type: "website",
  },
};

// Proper React 19 layout props type
type LayoutProps = {
  children: React.ReactNode;
};

const themeInitializationScript = `(function(){var t='system';try{var s=localStorage.getItem('Calsiter-admin-theme');if(s==='light'||s==='dark'||s==='system')t=s;}catch(e){}var d=t==='dark';if(t==='system'){try{d=window.matchMedia('(prefers-color-scheme: dark)').matches;}catch(e){}}var v=d?'dark':'light';var r=document.documentElement;r.classList.remove('light','dark');r.classList.add(v);r.setAttribute('data-theme',v);r.style.colorScheme=v;r.style.setProperty('--app-shell-background',d?'#0a0a0a':'#ffffff');r.style.setProperty('--app-shell-skeleton',d?'#262626':'#f3f4f6');})();`;

export default function RootLayout({ children }: LayoutProps) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          id="admin-theme-init"
          dangerouslySetInnerHTML={{ __html: themeInitializationScript }}
        />
        <noscript>
          <link
            rel="stylesheet"
            href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
          />
        </noscript>
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${poppins.variable} antialiased`}
      >
        {/* Instant Loading Screen - Shows immediately on page load */}
        <div id="instant-loading-screen" className="facebook-loading-screen">
          <div className="facebook-loading-overlay">
            <div className="facebook-loading-content">
              {/* Company Logo Animation */}
              <div className="facebook-logo-container">
                <div className="facebook-logo">
                  {/* @ts-ignore -- Next.js Image component type issue with React 19 */}
                  <Image
                    src="/logo.png?v=2"
                    alt="Calsiter Admin Logo"
                    width={48}
                    height={48}
                    className="facebook-logo-image"
                    priority
                    style={{ objectFit: 'contain' }}
                  />
                </div>

                {/* Pulsing Ring Animation */}
                <div className="facebook-pulse-ring"></div>
                <div className="facebook-pulse-ring facebook-pulse-ring-delay"></div>
              </div>

              {/* Loading Text */}
              <div className="facebook-loading-text">
                <h2>Calsiter Admin</h2>
                <p>Loading your dashboard...</p>
              </div>

              {/* Progress Bar */}
              <div className="facebook-progress-container">
                <div className="facebook-progress-bar">
                  <div className="facebook-progress-fill" style={{ width: '30%' }}></div>
                </div>
                <div className="facebook-progress-dots">
                  <div className="facebook-dot facebook-dot-1"></div>
                  <div className="facebook-dot facebook-dot-2"></div>
                  <div className="facebook-dot facebook-dot-3"></div>
                </div>
              </div>
            </div>

            {/* Background Pattern */}
            <div className="facebook-bg-pattern">
              <div className="facebook-bg-circle facebook-bg-circle-1"></div>
              <div className="facebook-bg-circle facebook-bg-circle-2"></div>
              <div className="facebook-bg-circle facebook-bg-circle-3"></div>
            </div>
          </div>
        </div>

        <FontAwesomeLoader />
        <Suspense fallback={null}>
          <ProvidersWithSession>
            {/* Inside Providers so it can never throw "No QueryClient set" */}
            <InstantLoadingController />
            {children}
          </ProvidersWithSession>
        </Suspense>
      </body>
    </html>
  );
}

/**
 * Session bootstrap — resolves server auth WITHOUT blocking first byte.
 * Previously RootLayout awaited CMS users/me before streaming anything,
 * so a slow CMS meant a blank tab (no HTML at all, up to the 10s timeout).
 * Now the static shell (instant-loading cover) streams immediately and this
 * fills in auth + content when ready. Client revalidates anyway when the
 * seed is null (AuthContext initializeAuth), so behavior is unchanged.
 */
async function ProvidersWithSession({ children }: LayoutProps) {
  const [initialUser, initialToken] = await Promise.all([
    getServerUser(),
    getServerToken(),
  ]);
  return (
    <Providers initialUser={initialUser} initialToken={initialToken}>
      {children}
    </Providers>
  );
}
