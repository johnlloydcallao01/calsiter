'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import type { SidebarProps } from '@/types';
import { SidebarItem } from '@/components/ui';
import { getIcon } from '@/utils';
import { legalLinks, sidebarMenuGroups } from '@/lib/sidebarNavigation';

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
  const hasActiveLegalLink = legalLinks.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  const [isLegalExpanded, setIsLegalExpanded] = React.useState(hasActiveLegalLink);

  React.useEffect(() => {
    if (hasActiveLegalLink) setIsLegalExpanded(true);
  }, [hasActiveLegalLink]);

  return (
    <aside
      data-sidebar="main"
      className={`fixed left-0 top-16 z-40 hidden h-[calc(100vh-4rem)] overflow-y-auto border-r border-gray-200 bg-white transition-all duration-300 lg:block ${
        isOpen ? 'w-60' : 'w-20'
      }`}
      style={{ scrollbarWidth: 'thin' }}
      onScroll={onScroll}
    >
      <div className="p-3 pb-6">
        <nav aria-label="Main navigation" className="space-y-4">
          {sidebarMenuGroups.map((group, groupIndex) => (
            <React.Fragment key={group.label}>
              {groupIndex > 0 && isOpen && <hr className="border-gray-200" />}
              <div className="space-y-1">
                <SidebarSectionLabel isOpen={isOpen}>{group.label}</SidebarSectionLabel>
                {group.items.map((item) => (
                  item.label === 'Legal' ? (
                    <div key={item.label} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => setIsLegalExpanded((expanded) => !expanded)}
                        className={`flex w-full items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          hasActiveLegalLink
                            ? 'bg-gray-100 text-gray-900'
                            : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                        }`}
                        aria-expanded={isLegalExpanded}
                        aria-controls="legal-sidebar-links"
                      >
                        <span className="flex-shrink-0">{getIcon('terms')}</span>
                        {isOpen && (
                          <>
                            <span className="ml-3 flex-1 truncate text-left">{item.label}</span>
                            <ChevronDown
                              className={`h-4 w-4 text-gray-400 transition-transform ${
                                isLegalExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </>
                        )}
                      </button>
                      {isOpen && isLegalExpanded && (
                        <div
                          id="legal-sidebar-links"
                          className="ml-4 space-y-1 border-l border-gray-200 pl-3"
                        >
                          {legalLinks.map((legalLink) => {
                            const active =
                              pathname === legalLink.href ||
                              pathname.startsWith(`${legalLink.href}/`);

                            return (
                              <Link
                                key={legalLink.href}
                                href={legalLink.href}
                                className={`flex w-full items-center rounded-lg px-3 py-2 text-sm transition-colors ${
                                  active
                                    ? 'bg-gray-100 font-medium text-gray-900'
                                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                                }`}
                              >
                                <span className="truncate">{legalLink.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <SidebarItem
                      key={item.label}
                      icon={item.icon}
                      label={item.label}
                      active={
                        item.href === '/'
                          ? pathname === '/'
                          : item.href === '/our-process'
                            ? pathname === '/our-process'
                            : item.href === '/why-choose-us'
                              ? pathname === '/why-choose-us'
                              : item.href === '/our-company'
                                ? pathname === '/our-company'
                                : item.href === '/blog'
                                  ? pathname === '/blog'
                                  : item.href === '/services'
                                    ? pathname === '/services' || pathname.startsWith('/services/')
                                    : item.href === '/intelligence'
                                      ? pathname === '/intelligence' ||
                                        pathname.startsWith('/intelligence/')
                                    : item.href === '/contact-us'
                                      ? pathname === '/contact-us'
                                      : item.href === '/free-audit'
                                        ? pathname === '/free-audit'
                                      : item.href === '/case-studies'
                                        ? pathname === '/case-studies' ||
                                          pathname.startsWith('/case-studies/')
                                      : item.href === '/portfolios'
                                        ? pathname === '/portfolios' ||
                                          pathname.startsWith('/portfolios/')
                                        : item.href === '/testimonials'
                                          ? pathname === '/testimonials' ||
                                            pathname.startsWith('/testimonials/')
                                            : item.href === '/faqs'
                                              ? pathname === '/faqs'
                                              : item.href === '/settings'
                                                ? pathname === '/settings'
                                          : false
                      }
                      collapsed={!isOpen}
                      href={item.href}
                    />
                  )
                ))}
              </div>
            </React.Fragment>
          ))}
        </nav>
      </div>
    </aside>
  );
}
