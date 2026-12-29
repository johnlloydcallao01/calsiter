import Link from 'next/link';
import { LegalPolicyPage, type LegalPolicySection } from '@/components/LegalPolicyPage';

export const metadata = {
  title: 'Cookie Policy | Calsiter',
  description: 'How Calsiter uses cookies and similar browser storage on its website.',
};

const sections: LegalPolicySection[] = [
  {
    heading: '1. What cookies and similar storage are',
    paragraphs: [
      'Cookies are small files that a website can store in your browser. Similar technologies include local storage and session storage, which can retain information in your browser without being cookies. This policy covers both where they are used by Calsiter’s website.',
    ],
  },
  {
    heading: '2. What the site currently uses',
    paragraphs: [
      'Calsiter’s account features use browser local storage for sign-in state and related account functionality. This is browser storage, not a cookie. Other site features may use necessary browser storage to preserve functionality you request.',
      'The current public pages do not initialize third-party advertising or analytics tags in the browser. If we add non-essential cookies or similar tracking technologies, we will update this policy and provide any consent choices required by applicable law before using them.',
    ],
  },
  {
    heading: '3. Your controls',
    paragraphs: [
      'Use the Settings page to review or change optional analytics and marketing preferences. Those choices are stored in this browser and can be withdrawn at any time by switching them off or restoring the site defaults. The current public pages do not load optional analytics or marketing trackers, so saving an opt-in does not activate a tracker that is not configured.',
      'You can also use your browser settings to block or remove cookies and clear local or session storage. Clearing account storage may sign you out or remove locally saved site state. Blocking essential storage may prevent some account or site functions from working correctly.',
    ],
  },
  {
    heading: '4. Third-party services and changes',
    paragraphs: [
      'Third-party services linked from the website may use their own cookies or similar technologies when you visit them. Their practices are governed by their own notices, not this policy.',
      'We may revise this policy as site features or legal requirements change. The current version and its last-updated date will be posted on this page.',
    ],
  },
];

export default function CookiesPage() {
  return (
    <>
      <LegalPolicyPage
        title="Cookie Policy"
        description="Learn about cookies and similar browser storage used by Calsiter’s website and account features."
        sections={sections}
      />
      <div className="mx-[10px] mb-8 rounded-xl border border-gray-200 bg-white p-5">
        <Link
          href="/settings"
          className="font-semibold text-red-800 underline underline-offset-2"
        >
          Review privacy preferences
        </Link>
      </div>
    </>
  );
}
