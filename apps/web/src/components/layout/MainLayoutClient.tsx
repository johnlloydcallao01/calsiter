'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Header, MobileFooter, Sidebar } from '@/components/layout';

export function MainLayoutClient({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const toggleSidebar = () => setSidebarOpen((open) => !open);
  const pathname = usePathname();
  const isDedicatedDetailPage =
    /^\/(?:blog|case-studies|portfolios|services|tools)\/[^/]+\/?$/.test(pathname);
  const hasMobileDetailHeader =
    /^\/(?:blog|case-studies|portfolios|services|tools)\/[^/]+\/?$/.test(pathname);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header
        sidebarOpen={sidebarOpen}
        onToggleSidebar={toggleSidebar}
        showSidebarToggle={!isDedicatedDetailPage}
        className={hasMobileDetailHeader ? 'hidden md:block' : undefined}
      />
      {!isDedicatedDetailPage && (
        <Sidebar isOpen={sidebarOpen} onToggle={toggleSidebar} />
      )}
      <main
        className={`${hasMobileDetailHeader ? 'min-h-screen pt-0 md:min-h-[calc(100vh-3.5rem)] md:pt-14' : 'min-h-[calc(100vh-3.5rem)] pt-14'} pb-[55px] md:pb-0 lg:min-h-[calc(100vh-4.0625rem)] lg:pt-0 ${
          isDedicatedDetailPage ? '' : sidebarOpen ? 'lg:ml-60' : 'lg:ml-20'
        }`}
      >
        {children}
      </main>
      <MobileFooter />
    </div>
  );
}
