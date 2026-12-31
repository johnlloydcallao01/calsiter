'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { submitFreeAuditRequest } from '@/lib/consultationSubmission';

const fieldClassName =
  'mt-1.5 w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-950 outline-none transition placeholder:text-gray-400 focus:border-rose-600 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-50';

const auditFocusOptions = [
  { value: 'seo', label: 'SEO & search visibility' },
  { value: 'website_experience', label: 'Website experience & conversion' },
  { value: 'paid_campaigns', label: 'Paid campaigns' },
  { value: 'content_brand', label: 'Content & brand' },
  { value: 'analytics_tracking', label: 'Analytics & tracking' },
  { value: 'not_sure', label: 'Not sure yet' },
];

const primaryGoalOptions = [
  { value: 'more_qualified_leads', label: 'Get more qualified leads' },
  { value: 'more_sales', label: 'Increase sales' },
  { value: 'improve_local_visibility', label: 'Improve local visibility' },
  { value: 'improve_website_conversions', label: 'Improve website conversions' },
  { value: 'improve_campaign_performance', label: 'Improve campaign performance' },
  { value: 'improve_measurement', label: 'Understand measurement and tracking' },
  { value: 'not_sure', label: 'Not sure yet' },
];

const paidPlatformOptions = [
  { value: 'google_ads', label: 'Google Ads' },
  { value: 'meta_ads', label: 'Meta Ads' },
  { value: 'tiktok_ads', label: 'TikTok Ads' },
  { value: 'linkedin_ads', label: 'LinkedIn Ads' },
  { value: 'other', label: 'Other' },
];

const conversionGoalOptions = [
  { value: 'lead_form', label: 'Lead form submissions' },
  { value: 'phone_calls', label: 'Phone calls' },
  { value: 'online_sales', label: 'Online sales' },
  { value: 'bookings', label: 'Bookings or appointments' },
  { value: 'other', label: 'Other' },
  { value: 'not_sure', label: 'Not sure yet' },
];

export function FreeAuditPageForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [selectedFocus, setSelectedFocus] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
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
      const result = await submitFreeAuditRequest({
        name: String(formData.get('name') ?? ''),
        email: String(formData.get('email') ?? ''),
        company: String(formData.get('company') ?? ''),
        businessWebsite: String(formData.get('businessWebsite') ?? ''),
        phone: String(formData.get('phone') ?? ''),
        auditFocus: String(formData.get('auditFocus') ?? ''),
        primaryGoal: String(formData.get('primaryGoal') ?? ''),
        targetArea: String(formData.get('targetArea') ?? ''),
        competitorUrls: String(formData.get('competitorUrls') ?? ''),
        paidPlatform: String(formData.get('paidPlatform') ?? ''),
        priorityPageUrl: String(formData.get('priorityPageUrl') ?? ''),
        conversionGoal: String(formData.get('conversionGoal') ?? ''),
        analyticsTools: String(formData.get('analyticsTools') ?? ''),
        targetAudience: String(formData.get('targetAudience') ?? ''),
        message: String(formData.get('message') ?? ''),
        consent: formData.get('consent') === 'on',
        website: String(formData.get('website') ?? ''),
        attachments: formData.getAll('attachments').filter(
          (value): value is File => value instanceof File && value.size > 0,
        ),
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      formElement.reset();
      setSelectedFocus('');
      setSelectedFiles([]);
      setSuccessMessage(result.message);
      setIsSubmitted(true);
    } catch (requestError) {
      console.error('Free audit request submission failed:', requestError);
      setError('We could not connect to the audit request service. Please try again later.');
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
          Your audit request is in.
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
          <label htmlFor="audit-name" className="block text-sm font-medium text-gray-800">
            Your name <span className="text-rose-700">*</span>
          </label>
          <input
            id="audit-name"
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
          <label htmlFor="audit-email" className="block text-sm font-medium text-gray-800">
            Work email <span className="text-rose-700">*</span>
          </label>
          <input
            id="audit-email"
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
          <label htmlFor="audit-company" className="block text-sm font-medium text-gray-800">
            Company <span className="text-gray-500">(optional)</span>
          </label>
          <input
            id="audit-company"
            name="company"
            type="text"
            autoComplete="organization"
            maxLength={120}
            disabled={isSubmitting}
            className={fieldClassName}
          />
        </div>
        <div>
          <label htmlFor="audit-phone" className="block text-sm font-medium text-gray-800">
            Phone <span className="text-gray-500">(optional)</span>
          </label>
          <input
            id="audit-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={32}
            disabled={isSubmitting}
            className={fieldClassName}
          />
        </div>
        <div>
          <label htmlFor="audit-business-website" className="block text-sm font-medium text-gray-800">
            Website to review <span className="text-gray-500">(optional)</span>
          </label>
          <input
            id="audit-business-website"
            name="businessWebsite"
            type="text"
            autoComplete="url"
            maxLength={255}
            placeholder="example.com"
            disabled={isSubmitting}
            className={fieldClassName}
          />
        </div>
        <div>
          <label htmlFor="audit-focus" className="block text-sm font-medium text-gray-800">
            What should we focus on? <span className="text-rose-700">*</span>
          </label>
          <select
            id="audit-focus"
            name="auditFocus"
            value={selectedFocus}
            onChange={(event) => setSelectedFocus(event.target.value)}
            required
            disabled={isSubmitting}
            className={fieldClassName}
          >
            <option value="" disabled>
              Select an area
            </option>
            {auditFocusOptions.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="audit-primary-goal" className="block text-sm font-medium text-gray-800">
            What’s your primary goal? <span className="text-rose-700">*</span>
          </label>
          <select
            id="audit-primary-goal"
            name="primaryGoal"
            defaultValue=""
            required
            disabled={isSubmitting}
            className={fieldClassName}
          >
            <option value="" disabled>
              Select your main goal
            </option>
            {primaryGoalOptions.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {selectedFocus === 'seo' && (
          <div>
            <label htmlFor="audit-target-area" className="block text-sm font-medium text-gray-800">
              Target city, region, or country <span className="text-gray-500">(optional)</span>
            </label>
            <input
              id="audit-target-area"
              name="targetArea"
              type="text"
              maxLength={255}
              placeholder="e.g. Cebu City or the Philippines"
              disabled={isSubmitting}
              className={fieldClassName}
            />
          </div>
        )}
        {selectedFocus === 'paid_campaigns' && (
          <div>
            <label htmlFor="audit-paid-platform" className="block text-sm font-medium text-gray-800">
              Which ad platform? <span className="text-gray-500">(optional)</span>
            </label>
            <select
              id="audit-paid-platform"
              name="paidPlatform"
              defaultValue=""
              disabled={isSubmitting}
              className={fieldClassName}
            >
              <option value="">Select a platform</option>
              {paidPlatformOptions.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}
        {selectedFocus === 'website_experience' && (
          <>
            <div>
              <label htmlFor="audit-priority-page" className="block text-sm font-medium text-gray-800">
                Priority page <span className="text-gray-500">(optional)</span>
              </label>
              <input
                id="audit-priority-page"
                name="priorityPageUrl"
                type="text"
                maxLength={255}
                placeholder="example.com/contact"
                disabled={isSubmitting}
                className={fieldClassName}
              />
            </div>
            <div>
              <label htmlFor="audit-conversion-goal" className="block text-sm font-medium text-gray-800">
                Desired conversion <span className="text-gray-500">(optional)</span>
              </label>
              <select
                id="audit-conversion-goal"
                name="conversionGoal"
                defaultValue=""
                disabled={isSubmitting}
                className={fieldClassName}
              >
                <option value="">Select a conversion</option>
                {conversionGoalOptions.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
        {selectedFocus === 'analytics_tracking' && (
          <div className="sm:col-span-2">
            <label htmlFor="audit-analytics-tools" className="block text-sm font-medium text-gray-800">
              Analytics tools you use <span className="text-gray-500">(optional)</span>
            </label>
            <input
              id="audit-analytics-tools"
              name="analyticsTools"
              type="text"
              maxLength={255}
              placeholder="e.g. Google Analytics 4, Search Console"
              disabled={isSubmitting}
              className={fieldClassName}
            />
          </div>
        )}
        {selectedFocus === 'content_brand' && (
          <div className="sm:col-span-2">
            <label htmlFor="audit-target-audience" className="block text-sm font-medium text-gray-800">
              Who are you trying to reach? <span className="text-gray-500">(optional)</span>
            </label>
            <input
              id="audit-target-audience"
              name="targetAudience"
              type="text"
              maxLength={255}
              placeholder="Describe your ideal customer or audience"
              disabled={isSubmitting}
              className={fieldClassName}
            />
          </div>
        )}
        <div className="sm:col-span-2">
          <label htmlFor="audit-competitors" className="block text-sm font-medium text-gray-800">
            Competitor websites to compare <span className="text-gray-500">(optional, up to 3)</span>
          </label>
          <textarea
            id="audit-competitors"
            name="competitorUrls"
            rows={2}
            maxLength={800}
            placeholder={'Add one website per line, for example:\ncompetitor-one.com\ncompetitor-two.com'}
            disabled={isSubmitting}
            className={`${fieldClassName} resize-y`}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="audit-message" className="block text-sm font-medium text-gray-800">
            Anything else that would help us understand your request?{' '}
            <span className="text-gray-500">(optional)</span>
          </label>
          <textarea
            id="audit-message"
            name="message"
            rows={5}
            maxLength={5000}
            disabled={isSubmitting}
            placeholder="Share a challenge, question, or useful context that isn’t covered above."
            className={`${fieldClassName} resize-y`}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="audit-attachments" className="block text-sm font-medium text-gray-800">
            Supporting files <span className="text-gray-500">(optional, up to 3)</span>
          </label>
          <input
            id="audit-attachments"
            name="attachments"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
            multiple
            disabled={isSubmitting}
            onChange={(event) => setSelectedFiles(Array.from(event.currentTarget.files ?? []))}
            className={`${fieldClassName} file:mr-3 file:rounded-lg file:border-0 file:bg-rose-50 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-rose-800`}
          />
          <p className="mt-1.5 text-xs leading-relaxed text-gray-500">
            PDF or JPG, PNG, and WebP images; 10 MB max per file. You can upload reports or screenshots.
            Please remove passwords, account details, and customer personal information.
          </p>
          {selectedFiles.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs text-gray-600" aria-live="polite">
              {selectedFiles.map((file) => (
                <li key={`${file.name}-${file.lastModified}`}>
                  {file.name} ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="audit-website-check">Leave this field blank</label>
        <input
          id="audit-website-check"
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
          I agree that Calsiter may contact me about this free audit request.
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
          No passwords or account access needed. We’ll review your request and follow up by email.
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
              Request my free audit
              <ArrowRight aria-hidden="true" size={17} />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
