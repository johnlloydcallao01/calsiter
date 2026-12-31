'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { submitConsultationRequest } from '@/lib/consultationSubmission';

type ContactPageFormProps = {
  serviceOptions: string[];
};

const fieldClassName =
  'mt-1.5 w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-950 outline-none transition placeholder:text-gray-400 focus:border-rose-600 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-50';

export function ContactPageForm({ serviceOptions }: ContactPageFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (isSubmitted) successHeadingRef.current?.focus();
  }, [isSubmitted]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    setIsSubmitting(true);
    setError(null);

    try {
      const result = await submitConsultationRequest({
        name: String(formData.get('name') ?? ''),
        email: String(formData.get('email') ?? ''),
        company: String(formData.get('company') ?? ''),
        businessWebsite: String(formData.get('businessWebsite') ?? ''),
        phone: String(formData.get('phone') ?? ''),
        serviceInterest: String(formData.get('serviceInterest') ?? ''),
        timeframe: String(formData.get('timeframe') ?? ''),
        message: String(formData.get('message') ?? ''),
        consent: formData.get('consent') === 'on',
        source: 'contact-page',
        website: String(formData.get('website') ?? ''),
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      formElement.reset();
      setSuccessMessage(result.message);
      setIsSubmitted(true);
    } catch (requestError) {
      console.error('Contact page consultation submission failed:', requestError);
      setError('We could not connect to the consultation service. Please try again later.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div
        data-theme-surface="form-success"
        className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6"
        role="status"
        aria-live="polite"
      >
        <span className="inline-flex rounded-full bg-white p-3 text-emerald-700 shadow-sm">
          <CheckCircle2 aria-hidden="true" size={24} />
        </span>
        <h3
          ref={successHeadingRef}
          tabIndex={-1}
          className="mt-4 text-xl font-bold text-gray-950 focus:outline-none"
        >
          Your request has been received.
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-gray-700">{successMessage}</p>
        <button
          type="button"
          onClick={() => {
            setIsSubmitted(false);
            setSuccessMessage('');
          }}
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-rose-800 transition hover:text-rose-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-700"
        >
          Send another request
          <ArrowRight aria-hidden="true" size={16} />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={isSubmitting} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="block text-sm font-medium text-gray-800">
            Your name <span className="text-rose-700">*</span>
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            minLength={2}
            maxLength={100}
            required
            disabled={isSubmitting}
            className={fieldClassName}
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-sm font-medium text-gray-800">
            Work email <span className="text-rose-700">*</span>
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            disabled={isSubmitting}
            className={fieldClassName}
          />
        </div>
        <div>
          <label htmlFor="contact-company" className="block text-sm font-medium text-gray-800">
            Company <span className="text-gray-500">(optional)</span>
          </label>
          <input
            id="contact-company"
            name="company"
            type="text"
            autoComplete="organization"
            maxLength={120}
            disabled={isSubmitting}
            className={fieldClassName}
          />
        </div>
        <div>
          <label htmlFor="contact-phone" className="block text-sm font-medium text-gray-800">
            Phone <span className="text-gray-500">(optional)</span>
          </label>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={32}
            disabled={isSubmitting}
            className={fieldClassName}
          />
        </div>
        <div>
          <label htmlFor="contact-website" className="block text-sm font-medium text-gray-800">
            Website <span className="text-gray-500">(optional)</span>
          </label>
          <input
            id="contact-website"
            name="businessWebsite"
            type="text"
            autoComplete="url"
            maxLength={255}
            placeholder="https://"
            disabled={isSubmitting}
            className={fieldClassName}
          />
        </div>
        <div>
          <label htmlFor="contact-service" className="block text-sm font-medium text-gray-800">
            What would you like help with?
          </label>
          <select
            id="contact-service"
            name="serviceInterest"
            defaultValue=""
            disabled={isSubmitting}
            className={fieldClassName}
          >
            <option value="">Not sure yet</option>
            {serviceOptions.map((service) => (
              <option key={service} value={service}>
                {service}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="contact-timeframe" className="block text-sm font-medium text-gray-800">
            When are you hoping to get started?
          </label>
          <select
            id="contact-timeframe"
            name="timeframe"
            defaultValue="no_fixed_timeline"
            disabled={isSubmitting}
            className={`${fieldClassName} sm:max-w-sm`}
          >
            <option value="no_fixed_timeline">No fixed timeline</option>
            <option value="within_1_month">Within a month</option>
            <option value="within_1_to_3_months">In 1–3 months</option>
            <option value="later">Later</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="contact-message" className="block text-sm font-medium text-gray-800">
            What would you like to discuss? <span className="text-rose-700">*</span>
          </label>
          <textarea
            id="contact-message"
            name="message"
            rows={5}
            minLength={10}
            maxLength={5000}
            required
            disabled={isSubmitting}
            placeholder="Share your goals, current challenges, or what you would like to improve."
            className={`${fieldClassName} resize-y`}
          />
        </div>
      </div>

      <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="contact-website-check">Leave this field blank</label>
        <input
          id="contact-website-check"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <label className="flex items-start gap-3 text-sm leading-relaxed text-gray-600">
        <input
          name="consent"
          type="checkbox"
          required
          disabled={isSubmitting}
          className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 text-rose-700 accent-rose-700 focus:ring-rose-600"
        />
        <span>
          I agree that Calsiter may contact me about this consultation request.
          <span className="ml-1 text-rose-700">*</span>
        </span>
      </label>

      {error && (
        <p
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-gray-500">
          Required fields are marked with an asterisk. We’ll review your note and follow up by email.
        </p>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? (
            <>
              <Loader2 aria-hidden="true" size={17} className="animate-spin motion-reduce:animate-none" />
              Sending…
            </>
          ) : (
            <>
              Send your request
              <ArrowRight aria-hidden="true" size={17} />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
