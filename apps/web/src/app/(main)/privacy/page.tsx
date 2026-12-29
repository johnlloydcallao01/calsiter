import { LegalPolicyPage, type LegalPolicySection } from '@/components/LegalPolicyPage';

export const metadata = {
  title: 'Privacy Policy | Calsiter',
  description: 'Learn what information Calsiter collects through its website and enquiry forms and how it is used.',
};

const sections: LegalPolicySection[] = [
  {
    heading: '1. Who this policy covers',
    paragraphs: [
      'This policy explains how the Calsiter Digital website and team handle information received through the public website and its contact, consultation, and free-audit forms. It is not a substitute for any separate privacy notice shown in another product, marketplace, or transaction.',
      'Calsiter Digital is the brand and contact point for privacy questions about these website interactions. Use the contact form linked at the end of this page and identify your request as a privacy matter.',
    ],
  },
  {
    heading: '2. Information you provide',
    paragraphs: ['Depending on the form and the choices you make, we may receive:'],
    items: [
      'Contact details such as your name, work email, company, and optional phone number.',
      'Your enquiry, requested service, timing, goals, website address, audit focus, advertising platform, competitor URLs, and other context you choose to include.',
      'Files you voluntarily attach to a free-audit request, such as a PDF report or image screenshot.',
      'Your choice to agree to be contacted about a consultation or audit request.',
    ],
  },
  {
    heading: '3. Information collected when you use the site',
    paragraphs: [
      'Our systems may process technical and request information such as IP address, browser or device details, requested pages, timestamps, and error or security events. The contact endpoint uses a hashed form of the requester’s IP address for rate limiting and abuse prevention. Do not include passwords, access tokens, payment details, or sensitive customer data in a message or attachment.',
    ],
  },
  {
    heading: '4. How we use information',
    paragraphs: ['We use information for purposes such as:'],
    items: [
      'Responding to your question and reviewing consultation or audit requests.',
      'Saving consultation and audit request details in our CMS so the team can review and follow up; audit attachments are associated with the relevant request.',
      'Sending request notifications to the Calsiter team and communicating with you about the request.',
      'Protecting the site, preventing spam or abuse, troubleshooting, and meeting legal obligations.',
      'Considering a potential project when you ask us to do so. We do not use a form submission as permission to send unrelated marketing unless you separately opt in where that option is offered.',
    ],
  },
  {
    heading: '5. Service providers and disclosures',
    paragraphs: [
      'We may share information with service providers that help operate the website and respond to requests. For example, audit files are uploaded to Cloudinary storage, and Resend may process request notifications and related email. Our hosting, database, and security providers may also process technical or request data on our behalf.',
      'We do not sell personal information. We may disclose information when required by law, to protect rights and safety, or as part of a business transfer, subject to applicable law. Service providers may process information in locations outside your own; where required, we use appropriate safeguards for such transfers.',
    ],
  },
  {
    heading: '6. Retention and security',
    paragraphs: [
      'We keep information for as long as reasonably needed to respond to your request, manage a potential or active business relationship, meet legal obligations, resolve disputes, and protect our services. Retention may vary by record type; you may ask us to review or delete information, subject to legal or operational requirements.',
      'We use reasonable administrative and technical measures to protect information. No online transmission or storage system can be guaranteed completely secure.',
    ],
  },
  {
    heading: '7. Your choices and rights',
    paragraphs: [
      'Depending on the law that applies where you live, you may be able to request access to, correction of, or deletion of personal information, object to or restrict certain processing, or withdraw consent. To make a request, contact us through the website and provide enough context for us to locate the relevant submission. We may need to verify your identity before acting.',
      'You can choose not to provide optional information. Required form fields are needed to receive and respond to the related request.',
    ],
  },
  {
    heading: '8. Children and policy updates',
    paragraphs: [
      'The website and business enquiry forms are intended for business use and are not designed to collect information from children. If you believe a child has provided personal information through a form, contact us so we can review it.',
      'We may update this policy when our practices or legal obligations change. The current version and its last-updated date will be posted here.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPolicyPage
      title="Privacy Policy"
      description="This policy describes how information is handled when you browse the Calsiter website or contact us about a service or audit."
      sections={sections}
    />
  );
}
