import { LegalPolicyPage, type LegalPolicySection } from '@/components/LegalPolicyPage';

export const metadata = {
  title: 'Terms and Conditions | Calsiter',
  description: 'Terms governing access to and use of the Calsiter website and its enquiry forms.',
};

const sections: LegalPolicySection[] = [
  {
    heading: '1. About these terms',
    paragraphs: [
      'These terms apply when you visit or use the Calsiter website, its published content, and its contact, consultation, or free-audit forms. “Calsiter,” “we,” and “us” refer to the Calsiter Digital brand and the team operating this website.',
      'If you place an order through a separate marketplace or enter a paid services engagement, additional checkout terms, a proposal, or a signed agreement may apply. Those specific terms govern the relevant transaction if they conflict with this website notice.',
    ],
  },
  {
    heading: '2. Using the website',
    paragraphs: [
      'Use the website lawfully and in a way that does not disrupt its operation or interfere with other people’s use. You must not attempt unauthorized access, introduce malicious code, misuse forms, or use automated means to overload or extract the site in a way that harms its operation.',
      'When submitting a form, provide information you are authorized to share and keep it accurate. Do not send passwords, account access tokens, payment-card details, or sensitive personal or customer information through an enquiry form or upload.',
    ],
  },
  {
    heading: '3. Website content and intellectual property',
    paragraphs: [
      'Unless a page says otherwise, the site’s text, design, graphics, and other materials are owned by or licensed to Calsiter and are protected by applicable intellectual-property laws. You may view and use them for personal or internal business evaluation. You may not republish, commercially exploit, or modify them without permission, except where applicable law allows.',
      'Names, logos, and materials belonging to other organizations remain the property of their respective owners. A link or reference does not imply endorsement or partnership.',
    ],
  },
  {
    heading: '4. Enquiries, consultations, and free audits',
    paragraphs: [
      'Submitting a request does not create a client relationship or require either party to proceed with a project. A free audit is an initial, limited review based on the information and materials you choose to provide. It is not a guarantee of results, a complete technical or account-level audit, or legal, financial, or security advice.',
      'Any paid work, scope, fees, delivery dates, ownership arrangements, and service-specific obligations will be agreed separately in a proposal or written agreement. Marketing and search outcomes depend on many factors outside our control, so we do not promise particular rankings, revenue, leads, or campaign results unless a signed agreement expressly says otherwise.',
    ],
  },
  {
    heading: '5. Information you submit',
    paragraphs: [
      'You retain rights to materials you submit. You give Calsiter permission to receive, store, and review them only as reasonably necessary to respond to your request, assess the proposed work, and operate the related service. You confirm that you have the right to provide those materials and that doing so does not violate another person’s rights or confidentiality.',
      'Our handling of personal information is described in the Privacy Policy.',
    ],
  },
  {
    heading: '6. Third-party services and availability',
    paragraphs: [
      'The website may link to or rely on third-party websites and services. We do not control third parties and are not responsible for their content, availability, or terms. Your use of those services is subject to their own terms and privacy notices.',
      'We aim to keep the website available and accurate, but features or content may change, be interrupted, or contain errors. To the extent permitted by law, the website and its general content are provided without a promise that they will be uninterrupted, error-free, or suitable for every purpose.',
    ],
  },
  {
    heading: '7. Liability and your rights',
    paragraphs: [
      'Nothing in these terms excludes or limits liability or consumer rights that cannot lawfully be excluded or limited. To the extent permitted by applicable law, Calsiter is not responsible for indirect or consequential loss arising solely from your use of this informational website. A separate written service agreement may contain more specific liability terms for that engagement.',
    ],
  },
  {
    heading: '8. Changes and applicable law',
    paragraphs: [
      'We may update these terms when the website or our practices change. The updated version will appear on this page with a revised date. Changes apply from publication and do not retroactively alter a signed agreement.',
      'Mandatory laws that apply to you remain in effect. Any governing-law or dispute-resolution terms for paid services will be stated in the applicable written agreement; this website notice does not select a jurisdiction.',
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPolicyPage
      title="Terms and Conditions"
      description="Please read these terms before using Calsiter’s website, published content, or enquiry forms."
      sections={sections}
    />
  );
}
