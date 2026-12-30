'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { HeaderProps } from '@/types';
import { SearchBar } from '@/components/search/SearchBar';
import { PublicNotificationsBell } from '@/components/notifications/PublicNotificationsBell';
import { MarketingAssistantChat } from '@/components/layout/MarketingAssistantChat';
import {
  rememberMemberAuthentication,
  toMemberIdentity,
  type MemberIdentity,
} from '@/lib/memberAuth';

export function Header({
  sidebarOpen,
  onToggleSidebar,
  showSidebarToggle = true,
  className = '',
}: HeaderProps) {
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isMarketingChatOpen, setIsMarketingChatOpen] = useState(false);
  const [member, setMember] = useState<MemberIdentity | null>(null);
  const marketingChatTriggerRef = useRef<HTMLButtonElement>(null);
  const closeMarketingChat = useCallback(() => {
    setIsMarketingChatOpen(false);
    window.setTimeout(() => marketingChatTriggerRef.current?.focus(), 0);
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

    void fetch('/api/member-auth/session', {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Member session lookup failed (${response.status}).`);
        }
        return (await response.json()) as { user?: unknown };
      })
      .then((session) => {
        if (identityChanged) return;
        if (session.user === null || session.user === undefined) {
          setMember(null);
          rememberMemberAuthentication(false);
        } else {
          const user = toMemberIdentity(session.user);
          if (!user) throw new Error('Member session lookup returned an invalid identity.');
          setMember(user);
          rememberMemberAuthentication(true);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error('[header] Could not resolve member session:', error);
          rememberMemberAuthentication(false);
        }
      });

    return () => {
      controller.abort();
      window.removeEventListener('member:identity-change', handleMemberIdentityChange);
    };
  }, []);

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
            <button
              ref={marketingChatTriggerRef}
              type="button"
              onClick={() => setIsMarketingChatOpen((current) => !current)}
              aria-label={isMarketingChatOpen ? 'Close marketing assistant chat' : 'Open marketing assistant chat'}
              aria-expanded={isMarketingChatOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-700"
            >
              <MessageCircle aria-hidden="true" className="h-5 w-5" />
            </button>
            <PublicNotificationsBell />
            {!member ? (
              <div
                aria-hidden="true"
                className="member-profile-skeleton h-9 w-9 shrink-0 animate-pulse rounded-full bg-gray-200"
              />
            ) : (
              <Link
                href="/settings"
                aria-label="Open member profile settings"
                title={`${member.firstName} ${member.lastName}`.trim() || member.email}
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
            )}
          </div>
        </div>
      </header>
      {isMobileSearchOpen && (
        <SearchBar presentation="modal" onClose={() => setIsMobileSearchOpen(false)} />
      )}
      <MarketingAssistantChat isOpen={isMarketingChatOpen} onClose={closeMarketingChat} />
    </>
  );
}
