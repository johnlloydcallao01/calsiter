'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, CheckCircle2, Loader2, X } from 'lucide-react';
import {
  submitConsultationRequest,
  submitServiceDiscussionRequest,
} from '@/lib/consultationSubmission';

type ServiceDetails = {
  id: number;
  name: string;
};

type ConsultationRequestModalProps = {
  serviceOptions?: string[];
  service?: ServiceDetails;
  renderTrigger?: (openModal: () => void) => ReactNode;
};

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function canScrollUpFromTarget(target: EventTarget | null, scrollArea: HTMLElement) {
  let element = target instanceof HTMLElement ? target : null;

  while (element && element !== scrollArea) {
    const overflowY = window.getComputedStyle(element).overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll') && element.scrollTop > 0) {
      return true;
    }
    element = element.parentElement;
  }

  return scrollArea.scrollTop > 0;
}

export function ConsultationRequestModal({
  serviceOptions = [],
  service,
  renderTrigger,
}: ConsultationRequestModalProps) {
  const isServiceDiscussion = Boolean(service);
  const titleId = isServiceDiscussion ? 'service-discussion-title' : 'free-consultation-title';
  const descriptionId = isServiceDiscussion
    ? 'service-discussion-description'
    : 'free-consultation-description';
  const [isMounted, setIsMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [successMessage, setSuccessMessage] = useState('Your request has been received. We’ll review it and follow up by email.');
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
  } | null>(null);

  const closeModal = useCallback(() => {
    dragRef.current = null;
    setIsDragging(false);
    setDragOffset(0);
    setIsVisible(false);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setIsMounted(false);
      setIsSubmitted(false);
      setSuccessMessage('Your request has been received. We’ll review it and follow up by email.');
      setError(null);
      closeTimerRef.current = null;
    }, 300);
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const animationFrame = requestAnimationFrame(() => {
      setIsVisible(true);
      dialogRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
        return;
      }

      if (event.key !== 'Tab') return;

      const focusableElements = dialogRef.current?.querySelectorAll<HTMLElement>(focusableSelector);
      if (!focusableElements?.length) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(animationFrame);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [closeModal, isMounted]);

  useEffect(
    () => () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    const scrollArea = scrollAreaRef.current;
    if (!isMounted || !isVisible || !scrollArea) return;

    let touchDrag: {
      lastY: number;
      lastTime: number;
      dragStartY: number | null;
      velocityY: number;
    } | null = null;

    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        touchDrag = null;
        return;
      }

      const target = event.target;
      if (
        target instanceof Element &&
        target.closest('button, a, input, select, textarea, label, [contenteditable="true"]')
      ) {
        touchDrag = null;
        return;
      }

      const touch = event.touches[0];
      touchDrag = {
        lastY: touch.clientY,
        lastTime: event.timeStamp,
        dragStartY: null,
        velocityY: 0,
      };
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!touchDrag || event.touches.length !== 1) return;

      const touch = event.touches[0];
      const deltaY = touch.clientY - touchDrag.lastY;
      if (
        touchDrag.dragStartY === null &&
        deltaY > 0 &&
        !canScrollUpFromTarget(event.target, scrollArea)
      ) {
        touchDrag.dragStartY = touchDrag.lastY;
      }

      if (touchDrag.dragStartY !== null) {
        event.preventDefault();
        const elapsed = event.timeStamp - touchDrag.lastTime;
        if (elapsed > 0) {
          touchDrag.velocityY = (touch.clientY - touchDrag.lastY) / elapsed;
        }
        setDragOffset(Math.max(0, touch.clientY - touchDrag.dragStartY));
        setIsDragging(true);
      }

      touchDrag.lastY = touch.clientY;
      touchDrag.lastTime = event.timeStamp;
    };

    const finishTouchDrag = (event: TouchEvent) => {
      if (!touchDrag) return;
      const drag = touchDrag;
      touchDrag = null;
      if (drag.dragStartY === null) return;

      const touch = event.changedTouches[0];
      const endY = touch?.clientY ?? drag.lastY;
      const elapsed = event.timeStamp - drag.lastTime;
      const velocityY =
        elapsed > 0 ? (endY - drag.lastY) / elapsed : drag.velocityY;
      const distance = endY - drag.dragStartY;
      setIsDragging(false);
      if (distance > 100 || (distance > 24 && velocityY > 0.65)) {
        closeModal();
      } else {
        setDragOffset(0);
      }
    };

    const cancelTouchDrag = () => {
      if (!touchDrag || touchDrag.dragStartY === null) {
        touchDrag = null;
        return;
      }
      touchDrag = null;
      setIsDragging(false);
      setDragOffset(0);
    };

    scrollArea.addEventListener('touchstart', handleTouchStart, { passive: true });
    scrollArea.addEventListener('touchmove', handleTouchMove, { passive: false });
    scrollArea.addEventListener('touchend', finishTouchDrag, { passive: true });
    scrollArea.addEventListener('touchcancel', cancelTouchDrag, { passive: true });

    return () => {
      scrollArea.removeEventListener('touchstart', handleTouchStart);
      scrollArea.removeEventListener('touchmove', handleTouchMove);
      scrollArea.removeEventListener('touchend', finishTouchDrag);
      scrollArea.removeEventListener('touchcancel', cancelTouchDrag);
    };
  }, [closeModal, isMounted, isVisible]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const formData = new FormData(event.currentTarget);
    const requestBody = {
      name: String(formData.get('name') ?? ''),
      email: String(formData.get('email') ?? ''),
      company: String(formData.get('company') ?? ''),
      businessWebsite: String(formData.get('businessWebsite') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      serviceInterest: String(formData.get('serviceInterest') ?? ''),
      timeframe: String(formData.get('timeframe') ?? ''),
      message: String(formData.get('message') ?? ''),
      consent: formData.get('consent') === 'on',
      source: 'homepage' as const,
      website: String(formData.get('website') ?? ''),
    };

    try {
      const requestDetails = {
        name: requestBody.name,
        email: requestBody.email,
        company: requestBody.company,
        businessWebsite: requestBody.businessWebsite,
        phone: requestBody.phone,
        timeframe: requestBody.timeframe,
        message: requestBody.message,
        consent: requestBody.consent,
        website: requestBody.website,
      };
      const result = service
        ? await submitServiceDiscussionRequest({
            ...requestDetails,
            serviceId: service.id,
          })
        : await submitConsultationRequest({
            ...requestDetails,
            serviceInterest: requestBody.serviceInterest,
            source: 'homepage',
          });
      if (!result.success) {
        setError(result.error);
        return;
      }

      formRef.current?.reset();
      setSuccessMessage(result.message);
      setIsSubmitted(true);
    } catch (requestError) {
      console.error(
        `${isServiceDiscussion ? 'Service discussion' : 'Free consultation'} submission failed:`,
        requestError,
      );
      setError('We could not connect to the consultation service. Please try again later.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openModal = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    dragRef.current = null;
    setIsDragging(false);
    setDragOffset(0);
    setIsVisible(false);
    setIsSubmitted(false);
    setError(null);
    setIsMounted(true);
  };

  const handleDragStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || !event.isPrimary || event.button !== 0) return;
    if (canScrollUpFromTarget(event.target, event.currentTarget)) return;
    if (
      event.target instanceof Element &&
      event.target.closest('button, a, input, select, textarea, label, [contenteditable="true"]')
    ) {
      return;
    }

    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      velocityY: 0,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  };

  const handleDragMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const elapsed = event.timeStamp - drag.lastTime;
    if (elapsed > 0) drag.velocityY = (event.clientY - drag.lastY) / elapsed;
    drag.lastY = event.clientY;
    drag.lastTime = event.timeStamp;
    setDragOffset(event.clientY - drag.startY);
  };

  const handleDragEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    dragRef.current = null;
    setIsDragging(false);
    const distance = event.clientY - drag.startY;
    const elapsed = event.timeStamp - drag.lastTime;
    const velocityY =
      elapsed > 0 ? (event.clientY - drag.lastY) / elapsed : drag.velocityY;
    if (distance > 100 || (distance > 24 && velocityY > 0.65)) {
      closeModal();
      return;
    }
    setDragOffset(0);
  };

  const handleDragCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
    setDragOffset(0);
  };

  const modalHeader = (
    <header className="border-b border-gray-100 px-5 py-5 sm:px-7">
      <div
        aria-hidden="true"
        className="-mx-5 -mt-5 mb-3 flex h-10 touch-none cursor-grab items-center justify-center active:cursor-grabbing sm:-mx-7"
      >
        <span className="h-1 w-10 rounded-full bg-gray-300" />
      </div>
      <div className="flex items-start justify-between gap-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-rose-700">
            {isServiceDiscussion ? 'Service discussion' : 'Free consultation'}
          </p>
          <h2 id={titleId} className="mt-1.5 text-2xl font-bold tracking-tight text-gray-950">
            {isServiceDiscussion
              ? `Discuss ${service?.name}`
              : 'Tell us what you’re working toward.'}
          </h2>
          <p id={descriptionId} className="mt-2 max-w-xl text-sm leading-relaxed text-gray-600">
            {isServiceDiscussion
              ? `Tell us what you’re working toward with ${service?.name}. We’ll review your request and follow up by email.`
              : 'Share a little about your business and goals. We’ll review your request and follow up by email.'}
          </p>
        </div>
        <button
          type="button"
          onClick={closeModal}
          aria-label={isServiceDiscussion ? 'Close service discussion form' : 'Close consultation form'}
          className="shrink-0 rounded-full p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
        >
          <X aria-hidden="true" size={20} />
        </button>
      </div>
    </header>
  );

  return (
    <>
      {renderTrigger ? (
        renderTrigger(openModal)
      ) : (
        <button
          type="button"
          onClick={openModal}
          className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#be123c] ${
            isServiceDiscussion
              ? 'bg-rose-700 hover:bg-rose-800'
              : 'bg-gradient-to-r from-[#be123c] to-[#111111] hover:from-[#9f1232]'
          }`}
        >
          {isServiceDiscussion ? 'Discuss your goals' : 'Free Consultation'}
          {isServiceDiscussion && <ArrowRight aria-hidden="true" size={16} />}
        </button>
      )}

      {isMounted &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`fixed inset-0 z-[99999] flex items-end justify-center bg-gray-950/60 p-0 backdrop-blur-[2px] transition-opacity duration-300 motion-reduce:transition-none sm:p-4 ${
              isVisible ? 'opacity-100' : 'opacity-0'
            }`}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeModal();
            }}
          >
            <section
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              aria-describedby={descriptionId}
              data-theme-surface="dialog"
              tabIndex={-1}
              className={`flex max-h-[96dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none ${
                isDragging
                  ? 'transition-none'
                  : 'transition-transform duration-300 ease-out motion-reduce:transition-none'
              } motion-reduce:transform-none sm:max-h-[calc(100dvh-2rem)] sm:rounded-3xl ${
                isVisible ? 'translate-y-0' : 'translate-y-full'
              }`}
              style={
                isVisible && dragOffset !== 0
                  ? { transform: `translateY(${dragOffset}px)` }
                  : undefined
              }
            >
              {isSubmitted ? (
                <div
                  ref={scrollAreaRef}
                  className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
                  onPointerDown={handleDragStart}
                  onPointerMove={handleDragMove}
                  onPointerUp={handleDragEnd}
                  onPointerCancel={handleDragCancel}
                >
                  {modalHeader}
                  <div className="p-6 sm:p-8" role="status" aria-live="polite">
                    <div className="mx-auto flex max-w-lg flex-col items-center py-8 text-center">
                      <span className="rounded-full bg-emerald-50 p-4 text-emerald-700">
                        <CheckCircle2 aria-hidden="true" size={30} />
                      </span>
                      <h3 className="mt-5 text-xl font-bold text-gray-950">
                        {isServiceDiscussion
                          ? 'Your service discussion request has been received.'
                          : 'Your consultation request has been received.'}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-gray-600">
                        {successMessage}
                      </p>
                      <button
                        type="button"
                        onClick={closeModal}
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                      >
                        Done
                        <ArrowRight aria-hidden="true" size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <form ref={formRef} onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                  <div
                    ref={scrollAreaRef}
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
                    onPointerDown={handleDragStart}
                    onPointerMove={handleDragMove}
                    onPointerUp={handleDragEnd}
                    onPointerCancel={handleDragCancel}
                  >
                    {modalHeader}
                    <div className="px-5 py-5 sm:px-7">
                      <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="consultation-name"
                          className="block text-sm font-medium text-gray-800"
                        >
                          Your name <span className="text-rose-700">*</span>
                        </label>
                        <input
                          id="consultation-name"
                          name="name"
                          type="text"
                          autoComplete="name"
                          maxLength={100}
                          required
                          disabled={isSubmitting}
                          className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-950 outline-none transition placeholder:text-gray-400 focus:border-rose-600 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-50"
                          placeholder="Your full name"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="consultation-email"
                          className="block text-sm font-medium text-gray-800"
                        >
                          Work email <span className="text-rose-700">*</span>
                        </label>
                        <input
                          id="consultation-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          maxLength={254}
                          required
                          disabled={isSubmitting}
                          className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-950 outline-none transition placeholder:text-gray-400 focus:border-rose-600 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-50"
                          placeholder="you@company.com"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="consultation-company"
                          className="block text-sm font-medium text-gray-800"
                        >
                          Company
                        </label>
                        <input
                          id="consultation-company"
                          name="company"
                          type="text"
                          autoComplete="organization"
                          maxLength={120}
                          disabled={isSubmitting}
                          className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-950 outline-none transition placeholder:text-gray-400 focus:border-rose-600 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-50"
                          placeholder="Company or organization"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="consultation-phone"
                          className="block text-sm font-medium text-gray-800"
                        >
                          Phone <span className="text-gray-500">(optional)</span>
                        </label>
                        <input
                          id="consultation-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          maxLength={32}
                          disabled={isSubmitting}
                          className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-950 outline-none transition placeholder:text-gray-400 focus:border-rose-600 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-50"
                          placeholder="+1 555 123 4567"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="consultation-website"
                          className="block text-sm font-medium text-gray-800"
                        >
                          Website <span className="text-gray-500">(optional)</span>
                        </label>
                        <input
                          id="consultation-website"
                          name="businessWebsite"
                          type="text"
                          autoComplete="url"
                          maxLength={255}
                          disabled={isSubmitting}
                          className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-950 outline-none transition placeholder:text-gray-400 focus:border-rose-600 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-50"
                          placeholder="https://yourwebsite.com"
                        />
                      </div>
                      {service ? (
                        <div>
                          <span className="block text-sm font-medium text-gray-800">Service</span>
                          <p className="mt-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-700">
                            {service.name}
                          </p>
                        </div>
                      ) : (
                        <div>
                          <label
                            htmlFor="consultation-service"
                            className="block text-sm font-medium text-gray-800"
                          >
                            What would you like help with?
                          </label>
                          <select
                            id="consultation-service"
                            name="serviceInterest"
                            defaultValue=""
                            disabled={isSubmitting}
                            className="mt-1.5 w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-rose-600 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-50"
                          >
                            <option value="">Not sure yet</option>
                            {serviceOptions.map((service) => (
                              <option key={service} value={service}>
                                {service}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="consultation-timeframe"
                          className="block text-sm font-medium text-gray-800"
                        >
                          When are you hoping to get started?
                        </label>
                        <select
                          id="consultation-timeframe"
                          name="timeframe"
                          defaultValue="no_fixed_timeline"
                          disabled={isSubmitting}
                          className="mt-1.5 w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-rose-600 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-50 sm:max-w-sm"
                        >
                          <option value="no_fixed_timeline">No fixed timeline</option>
                          <option value="within_1_month">Within a month</option>
                          <option value="within_1_to_3_months">In 1–3 months</option>
                          <option value="later">Later</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="consultation-message"
                          className="block text-sm font-medium text-gray-800"
                        >
                          What would you like to discuss? <span className="text-rose-700">*</span>
                        </label>
                        <textarea
                          id="consultation-message"
                          name="message"
                          rows={4}
                          minLength={10}
                          maxLength={5000}
                          required
                          disabled={isSubmitting}
                          className="mt-1.5 w-full resize-y rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-950 outline-none transition placeholder:text-gray-400 focus:border-rose-600 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-50"
                          placeholder="Tell us about your goals, current challenges, or what you'd like to improve."
                        />
                      </div>
                    </div>

                        <div className="sr-only" aria-hidden="true">
                          <label htmlFor="consultation-website-confirmation">Leave this field blank</label>
                          <input
                            id="consultation-website-confirmation"
                            name="website"
                            type="text"
                            tabIndex={-1}
                            autoComplete="off"
                          />
                        </div>

                        {error && (
                          <p
                            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                            role="alert"
                          >
                            {error}
                          </p>
                        )}

                        <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-gray-600">
                          <input
                            type="checkbox"
                            name="consent"
                            required
                            disabled={isSubmitting}
                            className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 accent-rose-700 focus:ring-rose-600"
                          />
                          <span>
                            I agree that Calsiter may contact me about this {isServiceDiscussion ? 'service discussion' : 'consultation'} request.
                            <span className="ml-1 text-rose-700">*</span>
                          </span>
                        </label>
                      </div>
                    </div>

                  <footer className="flex flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                    <p className="text-xs leading-relaxed text-gray-500">
                      Your details will be used to review and respond to this request.
                    </p>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 aria-hidden="true" size={17} className="animate-spin" />
                          Sending request…
                        </>
                      ) : (
                        <>
                          {isServiceDiscussion ? 'Send discussion request' : 'Request a consultation'}
                          <ArrowRight aria-hidden="true" size={16} />
                        </>
                      )}
                    </button>
                  </footer>
                </form>
              )}
            </section>
          </div>,
          document.body,
        )}
    </>
  );
}
