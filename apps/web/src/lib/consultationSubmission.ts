export type ConsultationRequestSource = 'homepage' | 'contact-page';

export type ConsultationRequestSubmission = {
  name: string;
  email: string;
  company: string;
  businessWebsite: string;
  phone: string;
  serviceInterest: string;
  timeframe: string;
  message: string;
  consent: boolean;
  source: ConsultationRequestSource;
  website: string;
};

export type ServiceDiscussionRequestSubmission = {
  name: string;
  email: string;
  company: string;
  businessWebsite: string;
  phone: string;
  serviceId: number;
  timeframe: string;
  message: string;
  consent: boolean;
  website: string;
};

export type FreeAuditRequestSubmission = {
  name: string;
  email: string;
  company: string;
  businessWebsite: string;
  phone: string;
  auditFocus: string;
  primaryGoal: string;
  targetArea: string;
  competitorUrls: string;
  paidPlatform: string;
  priorityPageUrl: string;
  conversionGoal: string;
  analyticsTools: string;
  targetAudience: string;
  message: string;
  consent: boolean;
  website: string;
  attachments: File[];
};

type SubmissionResult =
  | { success: true; message: string }
  | { success: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function submitConsultationRequest(
  submission: ConsultationRequestSubmission,
): Promise<SubmissionResult> {
  return submitWebsiteContactRequest(
    { ...submission, topic: 'consultation' },
    'Consultation',
  );
}

export async function submitServiceDiscussionRequest(
  submission: ServiceDiscussionRequestSubmission,
): Promise<SubmissionResult> {
  return submitWebsiteContactRequest(
    { ...submission, topic: 'service-discussion' },
    'Service discussion',
  );
}

export async function submitFreeAuditRequest(
  submission: FreeAuditRequestSubmission,
): Promise<SubmissionResult> {
  return submitWebsiteContactRequest(
    { ...submission, topic: 'audit' },
    'Free audit',
  );
}

async function submitWebsiteContactRequest(
  submission: Record<string, string | boolean | number | File[]>,
  requestLabel: string,
): Promise<SubmissionResult> {
  const configuredApiBase = process.env.NEXT_PUBLIC_CALSITER_API_URL?.trim();
  const apiBase = configuredApiBase
    ? configuredApiBase.replace(/\/+$/, '')
    : process.env.NODE_ENV === 'development'
      ? 'http://localhost:3006/api'
      : null;

  if (!apiBase) {
    return {
      success: false,
      error: `${requestLabel} requests are not configured. Please try again later.`,
    };
  }

  const attachments = submission.attachments
  const hasAttachments = Array.isArray(attachments) && attachments.length > 0
  const headers: HeadersInit = hasAttachments ? {} : { 'Content-Type': 'application/json' }
  const body: BodyInit = hasAttachments
    ? Object.entries(submission).reduce((formData, [key, value]) => {
        if (Array.isArray(value)) {
          value.forEach((file) => formData.append(key, file));
        } else {
          formData.append(key, String(value));
        }
        return formData;
      }, new FormData())
    : JSON.stringify(submission);

  const response = await fetch(`${apiBase}/website/contact`, {
    method: 'POST',
    headers,
    body,
  });

  let responseBody: unknown;
  try {
    responseBody = await response.json();
  } catch {
    return {
      success: false,
      error: `We could not read the ${requestLabel.toLowerCase()} service response. Please try again.`,
    };
  }

  if (!response.ok || !isRecord(responseBody) || responseBody.success !== true) {
    return {
      success: false,
      error:
        isRecord(responseBody) && typeof responseBody.error === 'string'
          ? responseBody.error
          : `We could not send your ${requestLabel.toLowerCase()} request right now. Please try again.`,
    };
  }

  return {
    success: true,
    message:
      typeof responseBody.message === 'string'
        ? responseBody.message
        : 'Your request has been received. We’ll review it and follow up by email.',
  };
}
