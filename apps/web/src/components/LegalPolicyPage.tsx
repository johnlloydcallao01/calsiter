import Link from 'next/link';

export type LegalPolicySection = {
  heading: string;
  paragraphs?: string[];
  items?: string[];
};

type LegalPolicyPageProps = {
  title: string;
  description: string;
  sections: LegalPolicySection[];
};

export function LegalPolicyPage({
  title,
  description,
  sections,
}: LegalPolicyPageProps) {
  return (
    <div className="m-[10px]">
      <header className="relative isolate overflow-hidden rounded-3xl bg-gray-950 p-6 text-white shadow-sm sm:p-9 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -top-32 h-96 w-96 rounded-full bg-rose-700/25 blur-3xl"
        />
        <div className="relative max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-rose-200">
            Legal information
          </p>
          <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
            {title}
          </h1>
          <p className="mt-5 text-base leading-relaxed text-gray-300 sm:text-lg">
            {description}
          </p>
          <p className="mt-4 text-xs font-medium text-gray-400">
            Last updated: December 28, 2026
          </p>
        </div>
      </header>

      <div className="mt-8 w-full space-y-5">
        {sections.map(({ heading, paragraphs, items }) => (
          <section
            key={heading}
            className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8"
          >
            <h2 className="text-xl font-bold tracking-tight text-gray-950 sm:text-2xl">
              {heading}
            </h2>
            {paragraphs?.map((paragraph) => (
              <p
                key={paragraph}
                className="mt-3 text-sm leading-7 text-gray-700 sm:text-base"
              >
                {paragraph}
              </p>
            ))}
            {items && (
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-gray-700 sm:text-base">
                {items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            )}
          </section>
        ))}

        <div className="rounded-3xl border border-rose-100 bg-gradient-to-br from-rose-50 via-white to-red-50 p-5 sm:p-7">
          <h2 className="text-lg font-bold text-gray-950">Questions about this page?</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">
            Contact Calsiter using our <Link className="font-semibold text-rose-800 underline underline-offset-2" href="/contact-us">contact form</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
