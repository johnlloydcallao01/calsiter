'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { LogOut, Settings } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { HeaderProps } from '@/types';
import { SearchBar } from '@/components/search/SearchBar';
import { PublicNotificationsBell } from '@/components/notifications/PublicNotificationsBell';
import { MarketingAssistantChatLauncher } from '@/components/layout/MarketingAssistantChatLauncher';
import {
  notifyMemberIdentityChange,
  rememberMemberAuthentication,
  toMemberIdentity,
  type MemberIdentity,
} from '@/lib/memberAuth';

const MEMBER_SESSION_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;

async function fetchMemberSession(signal?: AbortSignal): Promise<MemberIdentity | null> {
  const response = await fetch('/api/member-auth/session', {
    cache: 'no-store',
    signal,
  });
  if (!response.ok) {
    throw new Error(`Member session lookup failed (${response.status}).`);
  }

  const session = (await response.json()) as { user?: unknown };
  if (session.user === null || session.user === undefined) return null;

  const user = toMemberIdentity(session.user);
  if (!user) throw new Error('Member session lookup returned an invalid identity.');
  return user;
}

export function Header({
  sidebarOpen,
  onToggleSidebar,
  showSidebarToggle = true,
  className = '',
}: HeaderProps) {
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [member, setMember] = useState<MemberIdentity | null>(null);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [profileMenuError, setProfileMenuError] = useState<string | null>(null);
  const profileMenuContainerRef = useRef<HTMLDivElement>(null);
  const profileMenuTriggerRef = useRef<HTMLAnchorElement>(null);
  const profileMenuDialogRef = useRef<HTMLDivElement>(null);
  const closeProfileMenu = useCallback((restoreFocus = false) => {
    setIsProfileMenuOpen(false);
    setProfileMenuError(null);
    if (restoreFocus) {
      window.setTimeout(() => profileMenuTriggerRef.current?.focus(), 0);
    }
  }, []);

  useEffect(() => {
    let identityChanged = false;
    const controller = new AbortController();

    const handleMemberIdentityChange = (event: Event) => {
      const user = (event as CustomEvent<unknown>).detail;
      const parsedUser = user === null ? null : toMemberIdentity(user);
      if (user === null || parsedUser) {
        identityChanged = true;
        controller.abort();
        setMember(parsedUser);
      }
    };

    window.addEventListener('member:identity-change', handleMemberIdentityChange);

    void fetchMemberSession(controller.signal)
      .then((user) => {
        if (identityChanged) return;
        setMember(user);
        rememberMemberAuthentication(user !== null);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error('[header] Could not resolve member session:', error);
        }
      });

    return () => {
      controller.abort();
      window.removeEventListener('member:identity-change', handleMemberIdentityChange);
    };
  }, []);

  useEffect(() => {
    if (!member) return;
    let active = true;

    async function refreshSession() {
      try {
        const user = await fetchMemberSession();
        if (!active) return;
        if (!user) {
          notifyMemberIdentityChange(null);
          return;
        }
        setMember(user);
        rememberMemberAuthentication(true);
      } catch (error: unknown) {
        if (active) {
          console.error('[header] Could not refresh member session:', error);
        }
      }
    }

    const intervalId = window.setInterval(
      () => void refreshSession(),
      MEMBER_SESSION_REFRESH_INTERVAL_MS,
    );
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [member]);

  useEffect(() => {
    if (!isProfileMenuOpen) return;
    const focusTimer = window.setTimeout(() => {
      profileMenuDialogRef.current
        ?.querySelector<HTMLElement>('[data-profile-menu-item]')
        ?.focus();
    }, 0);

    function handlePointerDown(event: MouseEvent) {
      if (!profileMenuContainerRef.current?.contains(event.target as Node)) {
        closeProfileMenu(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeProfileMenu(true);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeProfileMenu, isProfileMenuOpen]);

  useEffect(() => {
    if (!member) setIsProfileMenuOpen(false);
  }, [member]);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setProfileMenuError(null);
    try {
      const response = await fetch('/api/member-auth/logout', { method: 'POST' });
      if (!response.ok) {
        throw new Error(`Logout failed (${response.status}).`);
      }
      setMember(null);
      notifyMemberIdentityChange(null);
      setIsProfileMenuOpen(false);
    } catch (error: unknown) {
      console.error('[header] Could not log out:', error);
      setProfileMenuError('Could not log out. Please try again.');
    } finally {
      setIsLoggingOut(false);
    }
  }

  const memberName = member ? `${member.firstName} ${member.lastName}`.trim() : '';

  return (
    <>
      <header className={`fixed left-0 right-0 top-0 z-50 border-b border-gray-200 bg-white lg:sticky lg:top-0 ${className}`}>
        <div className="flex h-14 items-center justify-between px-3 lg:h-[65px] lg:px-4">
          <div className="flex min-w-0 items-center gap-4">
            {showSidebarToggle && (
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
            )}
            <a href="/" aria-label="Calsiter home" className="shrink-0">
              <Image
                src="/full-text-logo.webp?v=b175e4886a45"
                alt="Calsiter"
                width={400}
                height={100}
                priority
                className="h-10 w-auto object-contain lg:h-12"
              />
            </a>
          </div>

          <div className="mx-6 hidden max-w-2xl flex-1 lg:flex">
            <SearchBar />
          </div>

          <div className="flex items-center gap-2 text-gray-600 lg:gap-4">
            <button
              type="button"
              onClick={() => setIsMobileSearchOpen(true)}
              aria-label="Open search"
              className="rounded-full p-2 transition-colors hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 lg:hidden"
            >
              <i className="fa fa-search text-lg" aria-hidden="true" />
            </button>
            <MarketingAssistantChatLauncher />
            <PublicNotificationsBell />
            <div ref={profileMenuContainerRef} className="relative shrink-0">
              {!member ? (
                <div
                  aria-hidden="true"
                  className="member-profile-skeleton h-9 w-9 shrink-0 animate-pulse rounded-full bg-gray-200"
                />
              ) : (
                <>
                  <Link
                    ref={profileMenuTriggerRef}
                    href="/settings"
                    onClick={(event) => {
                      if (
                        event.defaultPrevented ||
                        event.button !== 0 ||
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey
                      ) {
                        return;
                      }
                      event.preventDefault();
                      if (isProfileMenuOpen) {
                        closeProfileMenu(false);
                        return;
                      }
                      setProfileMenuError(null);
                      setIsProfileMenuOpen(true);
                    }}
                    aria-label="Open member profile settings"
                    aria-haspopup="menu"
                    aria-expanded={isProfileMenuOpen}
                    title={memberName || member.email}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-100 text-xs font-semibold text-gray-700 transition hover:ring-2 hover:ring-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                  >
                    {member.profilePicture ? (
                      <Image
                        src={member.profilePicture.url}
                        alt=""
                        width={36}
                        height={36}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      `${member.firstName.slice(0, 1)}${member.lastName.slice(0, 1)}`.toUpperCase() || 'M'
                    )}
                  </Link>
                  {isProfileMenuOpen && (
                    <div
                      ref={profileMenuDialogRef}
                      role="menu"
                      aria-labelledby="member-account-menu-title"
                      data-theme-surface="dialog"
                      className="absolute right-0 top-full z-[70] mt-2 w-[min(16rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-gray-200 bg-white py-1.5 shadow-xl"
                    >
                      <div className="border-b border-gray-100 px-3.5 pb-2.5 pt-1.5">
                        <p id="member-account-menu-title" className="truncate text-sm font-semibold text-gray-950">
                          {memberName || member.email}
                        </p>
                        {memberName && member.email && (
                          <p className="truncate text-xs text-gray-500">{member.email}</p>
                        )}
                      </div>
                      <div className="space-y-1.5 p-1.5">
                        <Link
                          href="/settings"
                          role="menuitem"
                          data-profile-menu-item
                          onClick={() => closeProfileMenu(false)}
                          className="flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-gray-800 transition hover:bg-gray-100 focus-visible:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-700"
                        >
                          <Settings aria-hidden="true" className="h-4 w-4 text-gray-500" />
                          Settings
                        </Link>
                        <button
                          type="button"
                          role="menuitem"
                          data-profile-menu-item
                          onClick={() => void handleLogout()}
                          disabled={isLoggingOut}
                          className="flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium text-rose-700 transition hover:bg-rose-50 focus-visible:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <LogOut aria-hidden="true" className="h-4 w-4" />
                          {isLoggingOut ? 'Logging out…' : 'Logout'}
                        </button>
                        {profileMenuError && (
                          <p role="alert" className="px-2.5 py-1.5 text-xs text-rose-700">
                            {profileMenuError}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </header>
      {isMobileSearchOpen && (
        <SearchBar presentation="modal" onClose={() => setIsMobileSearchOpen(false)} />
      )}
    </>
  );
}
