'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Header, Sidebar } from '@/components/layout';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const toggleSidebar = () => setSidebarOpen((open) => !open);
  const pathname = usePathname();
  const isDedicatedDetailPage =
    /^\/(?:blog|case-studies)\/[^/]+\/?$/.test(pathname);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header
        sidebarOpen={sidebarOpen}
        onToggleSidebar={toggleSidebar}
        showSidebarToggle={!isDedicatedDetailPage}
      />
      {!isDedicatedDetailPage && (
        <Sidebar isOpen={sidebarOpen} onToggle={toggleSidebar} />
      )}
      <main
        className={`min-h-[calc(100vh-3.5rem)] pt-14 lg:min-h-[calc(100vh-4.0625rem)] lg:pt-0 ${
          isDedicatedDetailPage ? '' : sidebarOpen ? 'lg:ml-60' : 'lg:ml-20'
        }`}
      >
        {children}
      </main>
    </div>
  );
}
