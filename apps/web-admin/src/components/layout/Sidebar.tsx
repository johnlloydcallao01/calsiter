'use client';

import React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import type { SidebarProps } from '@/types';
import { SidebarItem, SidebarDropdownGroup } from '@/components/ui';
import Link from '@/components/ui/LinkWrapper';
import { useMediaQuery } from '@/hooks/useMediaQuery';

const dropdownActive = (pathname: string | null, startsWith: string) =>
  pathname === startsWith || pathname?.startsWith(startsWith + '/') || false;

const exactActive = (pathname: string | null, href: string) =>
  pathname === href;

function SidebarSectionLabel({ children, isOpen }: { children: React.ReactNode; isOpen: boolean }) {
  if (!isOpen) return null;
  return (
    <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-[#a1a1aa]">
      {children}
    </div>
  );
}

function renderChildLink(
  item: { label: string; href: string; isActive: boolean; prefetch?: boolean | 'auto' | null },
) {
  return (
    <div key={item.href}>
      <Link
        href={item.href as any}
        prefetch={item.prefetch ?? undefined}
        className={`flex w-full items-center rounded-lg px-3 py-2 text-sm transition-colors ${
          item.isActive
            ? 'bg-gray-100 font-medium text-gray-900 dark:bg-gray-800 dark:text-gray-100'
            : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-gray-100'
        }`}
      >
        <span className="truncate">{item.label}</span>
      </Link>
    </div>
  );
}

export function Sidebar({ isOpen, onToggle: _onToggle, mobileOpen = false, onCloseMobile, onScroll }: SidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  // On mobile the drawer should always render expanded (labels visible).
  // On desktop, honor the collapse state.
  const expanded = isDesktop ? isOpen : true;

  const [isVendorsExpanded, setIsVendorsExpanded] = React.useState(false);
  const [isPromotionsExpanded, setIsPromotionsExpanded] = React.useState(false);
  const hasActiveVendorsChild = dropdownActive(pathname, '/vendors') || dropdownActive(pathname, '/merchant-categories');

  const hasActivePromotionsChild = dropdownActive(pathname, '/promotions') || dropdownActive(pathname, '/coupons');
  const hasActivePlatformConfigChild = dropdownActive(pathname, '/settings/configuration');

  React.useEffect(() => { if (hasActiveVendorsChild) setIsVendorsExpanded(true); }, [hasActiveVendorsChild]);

  React.useEffect(() => { if (hasActivePromotionsChild) setIsPromotionsExpanded(true); }, [hasActivePromotionsChild]);


  const productType = searchParams.get('type');
  const accountTab = searchParams.get('tab');

  return (
    <>
      {/* Mobile backdrop overlay - only visible on small screens when drawer is open */}
      {mobileOpen && (
        <div
          className="fixed inset-x-0 top-[57px] sm:top-[65px] bottom-0 bg-black/50 z-40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        data-sidebar="admin"
        className={`fixed left-0 top-[57px] sm:top-[65px] bg-white dark:bg-[#171717] border-r border-gray-200 dark:border-[#262626] transition-all duration-300 overflow-y-auto sidebar-scroll z-50 lg:z-40
          w-64 h-[calc(100vh-57px)] sm:h-[calc(100vh-65px)] ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 ${isOpen ? 'lg:w-60' : 'lg:w-20'}`}
        onScroll={onScroll}
      >
      <div className="p-3 pb-20">
        <nav className="space-y-4">

          {/* Overview */}
          <div className="space-y-1">
            <SidebarSectionLabel isOpen={expanded}>Overview</SidebarSectionLabel>
            <SidebarItem icon="dashboard" label="Overview" active={exactActive(pathname, '/dashboard/overview') || exactActive(pathname, '/')} collapsed={!expanded} href="/dashboard/overview" />
            <SidebarItem icon="reports" label="Reports" active={dropdownActive(pathname, '/dashboard/reports')} collapsed={!expanded} href="/dashboard/reports" />
            <SidebarItem icon="orders" label="All Orders" active={exactActive(pathname, '/orders')} collapsed={!expanded} href="/orders" prefetch={true} />
            <SidebarItem icon="reviews" label="Ratings" active={dropdownActive(pathname, '/dashboard/ratings')} collapsed={!expanded} href="/dashboard/ratings" />
          </div>

          {expanded && <hr className="border-gray-200 dark:border-[#262626]" />}

          {/* Vendors & Listings */}
          <div className="space-y-1">
            <SidebarSectionLabel isOpen={expanded}>Vendors & Listings</SidebarSectionLabel>

            <SidebarDropdownGroup
              icon="vendors"
              label="Vendors"
              isOpen={expanded}
              isExpanded={isVendorsExpanded}
              onToggle={() => setIsVendorsExpanded((c) => !c)}
              active={hasActiveVendorsChild}
            >
              {renderChildLink({ label: 'All Vendors', href: '/vendors', isActive: exactActive(pathname, '/vendors') })}
              {renderChildLink({ label: 'Merchant Categories', href: '/merchant-categories', isActive: dropdownActive(pathname, '/merchant-categories') })}
            </SidebarDropdownGroup>

            <SidebarItem icon="products" label="Products" active={dropdownActive(pathname, '/products')} collapsed={!expanded} href="/products" prefetch={true} />

            <SidebarItem icon="tags" label="Attributes" active={dropdownActive(pathname, '/catalog/attributes')} collapsed={!expanded} href="/catalog/attributes" />

            <SidebarItem icon="categories" label="Product Categories" active={dropdownActive(pathname, '/product-categories')} collapsed={!expanded} href="/product-categories" prefetch={true} />

            <SidebarItem icon="tags" label="Product Tags" active={dropdownActive(pathname, '/catalog/tags')} collapsed={!expanded} href="/catalog/tags" />
          </div>

          {expanded && <hr className="border-gray-200 dark:border-[#262626]" />}

          {/* Finance */}
          <div className="space-y-1">
            <SidebarSectionLabel isOpen={expanded}>Finance</SidebarSectionLabel>

            <SidebarItem icon="payments" label="Refunds" active={dropdownActive(pathname, '/refunds')} collapsed={!expanded} href="/refunds" />

            <SidebarDropdownGroup
              icon="campaigns"
              label="Promotions"
              isOpen={expanded}
              isExpanded={isPromotionsExpanded}
              onToggle={() => setIsPromotionsExpanded((c) => !c)}
              active={hasActivePromotionsChild}
            >
              {renderChildLink({ label: 'Coupons', href: '/coupons', isActive: dropdownActive(pathname, '/coupons') && !dropdownActive(pathname, '/coupons/usage') })}
              {renderChildLink({ label: 'Coupon Usage Report', href: '/coupons/usage', isActive: dropdownActive(pathname, '/coupons/usage') })}
            </SidebarDropdownGroup>
          </div>

          {expanded && <hr className="border-gray-200 dark:border-[#262626]" />}

          {/* Content & Media */}
          <div className="space-y-1">
            <SidebarSectionLabel isOpen={expanded}>Content & Media</SidebarSectionLabel>
            <SidebarItem icon="media" label="Media Library" active={dropdownActive(pathname, '/media')} collapsed={!expanded} href="/media" prefetch />
            <SidebarItem icon="posts" label="Blog Posts" active={dropdownActive(pathname, '/posts')} collapsed={!expanded} href="/posts" />
          </div>

          {expanded && <hr className="border-gray-200 dark:border-[#262626]" />}

          {/* System Settings */}
          <div className="space-y-1">
            <SidebarSectionLabel isOpen={expanded}>System</SidebarSectionLabel>

            <SidebarItem icon="profile" label="Account" active={exactActive(pathname, '/account') && accountTab !== 'settings'} collapsed={!expanded} href="/account" prefetch />
            <SidebarItem icon="users" label="Users" active={dropdownActive(pathname, '/users')} collapsed={!expanded} href="/users" />

            <SidebarItem
              icon="integrations"
              label="Configurations"
              active={hasActivePlatformConfigChild}
              collapsed={!expanded}
              href="/settings/configuration"
            />

            <SidebarItem icon="security" label="Security" active={dropdownActive(pathname, '/settings/security')} collapsed={!expanded} href="/settings/security" />
          </div>

        </nav>
      </div>
    </aside>
    </>
  );
}
