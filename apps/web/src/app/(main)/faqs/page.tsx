import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { generateWebFAQStructuredData } from '@/server/utils/seo-utils';

export const metadata = {
  title: 'Frequently Asked Questions | Calsiter',
  description:
    'Answers about Calsiter’s digital marketing services, pricing, process, expected results, and free audit.',
};

export const dynamic = 'force-static';

const faqGroups = [
  {
    id: 'services',
    title: 'Services and fit',
    description: 'Find a useful place to start, whether you know what you need or not.',
    questions: [
      {
        question: 'What digital marketing services does Calsiter offer?',
        answer:
          'Our services include website creation and care, SEO, Meta Ads, content marketing, brand strategy, analytics and reporting, marketing automation, and ecommerce and conversion support. Visit our Services page for the current offerings and details.',
      },
      {
        question: 'How do I know which service is right for my business?',
        answer:
          'Start with the business outcome you want to improve—such as qualified leads, sales, visibility, or website conversions. We can review your goals and current situation, then discuss which service or combination makes sense. You do not need to have every detail figured out before contacting us.',
      },
      {
        question: 'Can I combine multiple services?',
        answer:
          'Yes. Different services can support the same business goal, but the right combination depends on your priorities, starting point, budget, and capacity. We clarify the recommended scope and deliverables before work begins.',
      },
      {
        question: 'Can you help if I do not have a website yet?',
        answer:
          'You can still contact us and explain what you are building. Website creation is among our services, and a free audit request does not require a website URL. We can discuss an appropriate starting point based on your situation.',
      },
    ],
  },
  {
    id: 'budget-results',
    title: 'Budget and results',
    description: 'Understand how scope, investment, and performance expectations are handled.',
    questions: [
      {
        question: 'How much do Calsiter’s services cost?',
        answer:
          'Cost depends on the service, scope, deliverables, and level of support involved. After understanding your goals, we can discuss a suitable scope and clarify fees before you decide whether to proceed. Contact us to talk through your needs.',
      },
      {
        question: 'Is advertising spend included in a Meta Ads service?',
        answer:
          'Advertising spend paid to a platform is separate from the agency’s service fees unless a written scope explicitly says otherwise. We will clarify what is included, how the campaign budget is handled, and any responsibilities before work begins.',
      },
      {
        question: 'How long does it take to see results?',
        answer:
          'Timing varies by service, competition, budget, your starting point, and how quickly recommendations can be implemented. Paid campaigns and SEO also work differently. We will set realistic expectations for the agreed work, but no specific timeline or outcome can be guaranteed.',
      },
      {
        question: 'Do you guarantee rankings, leads, or revenue?',
        answer:
          'No. Search rankings, lead volumes, and revenue depend on many factors beyond any one agency’s control. We focus on clear objectives, careful delivery, measurement where appropriate, and using evidence to decide what to improve next.',
      },
    ],
  },
  {
    id: 'working-together',
    title: 'Working together',
    description: 'Know what to expect from the first conversation through delivery.',
    questions: [
      {
        question: 'What happens after I contact Calsiter?',
        answer:
          'We review the information you share, consider your goals and relevant services, and follow up by email with a practical next step. If the work may be a fit, we can discuss the scope, responsibilities, and how progress will be reviewed before delivery starts.',
      },
      {
        question: 'What information should I prepare?',
        answer:
          'A short description of your business, audience, current challenge, and desired outcome is a helpful start. Depending on the work, we may also discuss existing website or campaign information, available assets, measurement, and who will review or approve deliverables.',
      },
      {
        question: 'How will progress and results be communicated?',
        answer:
          'The review approach depends on the service and agreed scope. We aim to make the plan and progress visible, explain what the available evidence means, and connect recommendations to your business objectives. Any deliverables and review arrangements should be clear before work begins.',
      },
      {
        question: 'Do I need to share passwords or account access to get started?',
        answer:
          'No. Do not send passwords through a contact or audit form. We can begin by discussing your goals and the information you choose to share. If a later stage requires access for a specific task, the appropriate access and process can be discussed separately.',
      },
    ],
  },
  {
    id: 'free-audit',
    title: 'Free digital marketing audit',
    description: 'Learn what the complimentary review can—and cannot—do.',
    questions: [
      {
        question: 'What is included in the free audit?',
        answer:
          'It is a focused, human review based on the priority you select and the context or materials you provide. We follow up by email with practical observations and a possible next step. It is not an instant technical crawl, a complete account-level audit, or a guarantee of results.',
      },
      {
        question: 'Can I request an audit without a website?',
        answer:
          'Yes. The website URL is optional. Describe what you would like reviewed and select the most relevant focus in the form. This can be useful if you want to discuss advertising performance or another digital marketing question without a website.',
      },
      {
        question: 'Can I send screenshots or documents about my campaign?',
        answer:
          'Yes. The free audit form accepts image and PDF attachments, so you can share relevant screenshots or reports. Only include information you are comfortable sharing, and remove sensitive details where possible. Never include passwords or private login credentials.',
      },
      {
        question: 'Am I required to hire Calsiter after requesting an audit?',
        answer:
          'No. Sending a request does not obligate you to purchase services or proceed with a project. The review is an initial, limited look to help you consider a practical next step.',
      },
    ],
  },
];

const faqStructuredData = generateWebFAQStructuredData(
  faqGroups.flatMap(({ questions }) => questions),
);

export default function FAQsPage() {
  return (
    <div className="m-[10px]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqStructuredData) }}
      />

      <header className="relative isolate overflow-hidden rounded-3xl bg-gray-950 p-6 text-white shadow-sm sm:p-9 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -top-32 h-96 w-96 rounded-full bg-rose-700/25 blur-3xl"
        />
        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-rose-200">
            Help and answers
          </p>
          <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
            Frequently asked questions
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-gray-300 sm:text-lg">
            Clear answers about choosing a service, what working together looks like, and how to
            request a free audit.
          </p>
          <Link
            href="/contact-us"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
          >
            Ask us a question
            <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </div>
      </header>

      <nav aria-label="FAQ topics" className="mt-6 flex flex-wrap gap-2">
        {faqGroups.map(({ id, title }) => (
          <a
            key={id}
            href={`#${id}`}
            className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
          >
            {title}
          </a>
        ))}
      </nav>

      <div className="mt-8 space-y-10">
        {faqGroups.map(({ id, title, description, questions }) => (
          <section key={id} id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24">
            <div className="mb-4">
              <h2
                id={`${id}-heading`}
                className="text-2xl font-bold tracking-tight text-gray-950 sm:text-3xl"
              >
                {title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-600 sm:text-base">
                {description}
              </p>
            </div>

            <div className="divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              {questions.map(({ question, answer }) => (
                <details key={question} className="group p-5 sm:px-6">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-left font-semibold text-gray-950 marker:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-700 [&::-webkit-details-marker]:hidden">
                    <span>{question}</span>
                    <ChevronDown
                      aria-hidden="true"
                      size={20}
                      className="mt-0.5 shrink-0 text-rose-700 transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <p className="mt-3 pr-8 text-sm leading-7 text-gray-700 sm:text-base">
                    {answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section
        data-theme-surface="banner"
        className="mt-10 flex flex-col gap-5 rounded-3xl border border-rose-100 bg-gradient-to-r from-rose-50 via-white to-red-50 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
      >
        <div>
          <h2 className="text-xl font-bold tracking-tight text-gray-950 sm:text-2xl">
            Still have a question?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-600 sm:text-base">
            Tell us what you are trying to improve, and we can help you explore a sensible next step.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          <Link
            href="/contact-us"
            className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
          >
            Contact Calsiter
            <ArrowRight aria-hidden="true" size={17} />
          </Link>
          <Link
            href="/free-audit"
            className="inline-flex items-center rounded-xl border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-800 transition hover:border-gray-400 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
          >
            Request a free audit
          </Link>
        </div>
      </section>
    </div>
  );
}
