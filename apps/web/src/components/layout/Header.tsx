'use client';

import Image from 'next/image';
import type { HeaderProps } from '@/types';
import logo from '../../../public/full-text-logo.png';

export function Header({ sidebarOpen, onToggleSidebar }: HeaderProps) {
  return (
    <header className="fixed left-0 right-0 top-0 z-50 border-b border-gray-200 bg-white lg:sticky lg:top-0">
      <div className="flex h-14 items-center justify-between px-3 lg:h-[65px] lg:px-4">
        <div className="flex min-w-0 items-center gap-4">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="hidden rounded-full p-2 text-gray-800 transition-colors hover:bg-gray-100 lg:block"
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-expanded={sidebarOpen}
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <a href="/" aria-label="Calsiter home" className="shrink-0">
            <Image
              src={logo}
              alt="Calsiter"
              width={logo.width}
              height={logo.height}
              priority
              className="h-6 w-auto object-contain lg:h-8"
            />
          </a>
        </div>

        <div className="mx-6 hidden max-w-2xl flex-1 items-center lg:flex">
          <input
            type="search"
            aria-label="Search"
            placeholder="Search"
            readOnly
            className="h-10 w-full rounded-l-full border border-gray-300 px-4 text-sm text-gray-900 outline-none placeholder:text-gray-500 focus:border-blue-500"
          />
          <span
            aria-hidden="true"
            className="flex h-10 items-center justify-center rounded-r-full border border-l-0 border-gray-300 bg-gray-100 px-5 text-gray-700"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m21 21-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" />
            </svg>
          </span>
        </div>

        <div className="flex items-center gap-2 text-gray-600 lg:gap-4">
          <span aria-hidden="true" className="rounded-full p-2 lg:hidden">
            <i className="fa fa-search text-lg" aria-hidden="true" />
          </span>
          <span aria-hidden="true" className="rounded-full p-2">
            <i className="fas fa-bell text-lg" aria-hidden="true" />
          </span>
        </div>
      </div>
    </header>
  );
}
