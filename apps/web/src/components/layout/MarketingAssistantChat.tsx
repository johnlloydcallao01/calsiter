'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MessageCircle, X } from 'lucide-react';
import Image from 'next/image';

type ChatTurn = {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
};

type MarketingAssistantChatProps = {
  isOpen: boolean;
  onClose: () => void;
};

function AssistantAvatar() {
  return (
    <span aria-hidden="true" className="h-8 w-8 shrink-0 overflow-hidden rounded-full">
      <Image
        src="/logo.png?v=6ab0628a905f"
        alt=""
        width={32}
        height={32}
        className="h-full w-full object-cover"
      />
    </span>
  );
}

const suggestedQuestions = [
  'How can I improve website conversions?',
  'What should I prioritize for SEO?',
  'Help me plan a launch in another country.',
];

function isChatResponse(value: unknown): value is { answer: string } {
  return Boolean(
    value &&
      typeof value === 'object' &&
      'answer' in value &&
      typeof value.answer === 'string',
  );
}

function responseError(value: unknown): string | null {
  if (!value || typeof value !== 'object' || !('error' in value)) return null;
  return typeof value.error === 'string' ? value.error : null;
}

export function MarketingAssistantChat({ isOpen, onClose }: MarketingAssistantChatProps) {
  const dialogId = useId();
  const inputId = useId();
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const nextMessageId = useRef(0);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (conversationRef.current) {
      conversationRef.current.scrollTop = conversationRef.current.scrollHeight;
    }
  }, [messages, busy, isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  function addMessage(message: Omit<ChatTurn, 'id'>) {
    nextMessageId.current += 1;
    setMessages((current) => [...current, { ...message, id: nextMessageId.current }]);
  }

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const currentQuestion = question.trim();
    if (!currentQuestion || busy) return;

    const history = messages
      .filter((message) => !message.isError)
      .slice(-12)
      .map(({ role, content }) => ({ role, content: content.slice(0, 1600) }));

    addMessage({ role: 'user', content: currentQuestion });
    setQuestion('');
    setBusy(true);

    try {
      const response = await fetch('/api/marketing-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: currentQuestion, history }),
      });

      let payload: unknown;
      try {
        payload = await response.json() as unknown;
      } catch {
        addMessage({
          role: 'assistant',
          content: 'The assistant returned an unreadable response. Please try again.',
          isError: true,
        });
        return;
      }

      if (!response.ok) {
        addMessage({
          role: 'assistant',
          content: responseError(payload) ?? 'The assistant could not answer right now. Please try again.',
          isError: true,
        });
        return;
      }

      if (!isChatResponse(payload)) {
        addMessage({
          role: 'assistant',
          content: 'The assistant returned an invalid response. Please try again.',
          isError: true,
        });
        return;
      }

      addMessage({ role: 'assistant', content: payload.answer });
    } catch {
      addMessage({
        role: 'assistant',
        content: 'Could not connect to the assistant. Check your connection and try again.',
        isError: true,
      });
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  return createPortal(
    <section
      id={dialogId}
      role="dialog"
      aria-labelledby={`${dialogId}-title`}
      className="fixed left-0 top-0 z-[70] flex h-[100dvh] w-screen flex-col overflow-hidden bg-white xl:inset-auto xl:bottom-6 xl:right-6 xl:h-[min(42rem,calc(100dvh-3rem))] xl:max-h-[calc(100dvh-3rem)] xl:w-[min(26rem,calc(100vw-3rem))] xl:rounded-2xl xl:border xl:border-rose-200 xl:shadow-2xl"
    >
      <header className="flex shrink-0 items-center justify-between gap-3 bg-rose-700 px-4 py-3 text-white">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15">
            <MessageCircle aria-hidden="true" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 id={`${dialogId}-title`} className="text-sm font-semibold">
              Calsiter Marketing Assistant
            </h2>
            <p className="truncate text-xs text-rose-100">General guidance for marketing and growth</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close marketing assistant chat"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </header>

      <div
        ref={conversationRef}
        role="log"
        aria-label="Marketing assistant conversation"
        aria-live="polite"
        className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-gray-50 p-3"
      >
        {messages.length === 0 ? (
          <div className="flex items-end gap-2">
            <AssistantAvatar />
            <p className="max-w-[88%] rounded-2xl rounded-tl-md border border-gray-200 bg-white px-3 py-2.5 text-sm leading-relaxed text-gray-800 shadow-sm">
              Hi! Ask me about marketing, SEO, content, branding, advertising, website growth, or expanding into new markets. I can help with general questions too.
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex items-end gap-2 ${message.role === 'user' ? 'justify-end' : ''}`}
            >
              {message.role === 'assistant' && <AssistantAvatar />}
              <p
                className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3 py-2.5 text-sm leading-relaxed shadow-sm ${
                  message.role === 'user'
                    ? 'rounded-br-md bg-rose-700 text-white'
                    : message.isError
                      ? 'rounded-tl-md border border-amber-200 bg-amber-50 text-amber-900'
                      : 'rounded-tl-md border border-gray-200 bg-white text-gray-800'
                }`}
              >
                {message.content}
              </p>
            </div>
          ))
        )}

        {messages.length === 0 && (
          <div className="ml-10 flex flex-wrap gap-2">
            {suggestedQuestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  setQuestion(suggestion);
                  inputRef.current?.focus();
                }}
                className="rounded-full border border-rose-200 bg-white px-3 py-1.5 text-left text-xs text-rose-800 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        {busy && (
          <div role="status" className="flex items-end gap-2">
            <AssistantAvatar />
            <p className="rounded-2xl rounded-tl-md border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-600 shadow-sm">
              Thinking…
            </p>
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-gray-200 bg-white p-3">
        <form onSubmit={(event) => void sendMessage(event)} className="flex items-end gap-2">
          <label htmlFor={inputId} className="sr-only">Message the marketing assistant</label>
          <textarea
            ref={inputRef}
            id={inputId}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            maxLength={2000}
            rows={2}
            placeholder="Ask a question…"
            disabled={busy}
            className="min-h-10 min-w-0 flex-1 resize-none rounded-2xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-200 disabled:bg-gray-50"
          />
          <button
            type="submit"
            disabled={busy || !question.trim()}
            aria-label="Send message"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-rose-700 text-white transition-colors hover:bg-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
              <path d="M4 12 20 4l-5 16-3-7-8-1Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="m12 13 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </form>
        <p className="mt-1.5 text-right text-[11px] text-gray-500">
          Shift+Enter for a new line · {question.length}/2000
        </p>
      </div>
    </section>,
    document.body,
  );
}
