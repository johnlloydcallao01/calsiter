'use client';

import { useCallback, useRef, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { MarketingAssistantChat } from './MarketingAssistantChat';

export function MarketingAssistantChatLauncher() {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const closeChat = useCallback(() => {
    setIsOpen(false);
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  }, []);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-label={isOpen ? 'Close marketing assistant chat' : 'Open marketing assistant chat'}
        aria-expanded={isOpen}
        className="flex h-9 w-9 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-700"
      >
        <MessageCircle aria-hidden="true" className="h-5 w-5" />
      </button>
      <MarketingAssistantChat isOpen={isOpen} onClose={closeChat} />
    </>
  );
}
