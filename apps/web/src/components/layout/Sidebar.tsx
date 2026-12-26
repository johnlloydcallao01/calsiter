'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import type { SidebarProps } from '@/types';
import { SidebarItem } from '@/components/ui';

function SidebarSectionLabel({ children, isOpen }: { children: React.ReactNode; isOpen: boolean }) {
  if (!isOpen) return null;

  return (
    <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
      {children}
    </div>
  );
}

export function Sidebar({ isOpen, onScroll }: SidebarProps) {
  const pathname = usePathname();
  const menuGroups = [
    {
      label: 'Overview',
      items: [
        { label: 'Home', icon: 'home', href: '/' },
        { label: 'Our Services', icon: 'consulting', href: '/services' },
        { label: 'Our Process', icon: 'strategy', href: '/#our-process' },
        { label: 'Why Choose Us', icon: 'growth', href: '/#why-choose-us' },
        { label: 'Our Company', icon: 'leadership', href: '/#our-company' },
      ],
    },
    {
      label: 'Marketing & Content',
      items: [
        { label: 'Posts', icon: 'news', href: '/blog' },
        { label: 'Case Studies', icon: 'innovation', href: '/case-studies' },
        { label: 'Our Portfolios', icon: 'trending', href: '/portfolios' },
        { label: 'Business Tools', icon: 'integrations', href: '/#business-tools' },
      ],
    },
    {
      label: 'Leads & Conversion',
      items: [
        { label: 'Free Audit', icon: 'api', href: '/#free-audit' },
        { label: 'Contact Us', icon: 'feedback', href: '/#contact-us' },
        { label: 'Our Testimonials', icon: 'feedback', href: '/testimonials' },
        { label: 'FAQs', icon: 'help', href: '/#faqs' },
      ],
    },
    {
      label: 'System',
      items: [
        { label: 'Settings', icon: 'settings', href: '/#settings' },
        { label: 'Legal', icon: 'terms', href: '/#legal' },
      ],
    },
  ];

  return (
    <aside
      data-sidebar="main"
      className={`fixed left-0 top-16 z-40 hidden h-[calc(100vh-4rem)] overflow-y-auto border-r border-gray-200 bg-white transition-all duration-300 lg:block ${
        isOpen ? 'w-60' : 'w-20'
      }`}
      style={{ scrollbarWidth: 'thin', scrollbarColor: '#cbd5e1 transparent' }}
      onScroll={onScroll}
    >
      <div className="p-3 pb-6">
        <nav aria-label="Main navigation" className="space-y-4">
          {menuGroups.map((group, groupIndex) => (
            <React.Fragment key={group.label}>
              {groupIndex > 0 && isOpen && (
                <hr className="border-gray-200" />
              )}
              <div className="space-y-1">
                <SidebarSectionLabel isOpen={isOpen}>{group.label}</SidebarSectionLabel>
                {group.items.map((item) => (
                  <SidebarItem
                    key={item.label}
                    icon={item.icon}
                    label={item.label}
                    active={
                      item.href === '/'
                        ? pathname === '/'
                        : item.href === '/blog'
                          ? pathname === '/blog'
                          : item.href === '/services'
                            ? pathname === '/services' || pathname.startsWith('/services/')
                          : item.href === '/case-studies'
                            ? pathname === '/case-studies' || pathname.startsWith('/case-studies/')
                          : item.href === '/portfolios'
                            ? pathname === '/portfolios' || pathname.startsWith('/portfolios/')
                          : item.href === '/testimonials'
                            ? pathname === '/testimonials' || pathname.startsWith('/testimonials/')
                          : false
                    }
                    collapsed={!isOpen}
                    href={item.href}
                  />
                ))}
              </div>
            </React.Fragment>
          ))}
        </nav>
      </div>
    </aside>
  );
}
