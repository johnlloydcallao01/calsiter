import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PayloadRequest } from 'payload'
import { websiteContactHandler } from '../../src/endpoints/websiteContact'

function createRequest(
  body: unknown,
  ipAddress: string,
  payload?: unknown,
  formData?: FormData,
): PayloadRequest {
  return {
    method: 'POST',
    headers: new Headers({
      'x-real-ip': ipAddress,
      ...(formData ? { 'content-type': 'multipart/form-data; boundary=test-boundary' } : {}),
    }),
    json: async () => body,
    formData: async () => formData,
    payload,
  } as unknown as PayloadRequest
}

describe('website contact endpoint', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('sends a validated contact message through Resend with escaped HTML', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    vi.stubEnv('CALSITER_RESEND_API_KEY', 'test-resend-key')
    vi.stubEnv('CALSITER_RESEND_FROM_EMAIL', 'website@example.com')
    vi.stubEnv('CALSITER_CONTACT_TO_EMAIL', 'support@example.com')

    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const response = await websiteContactHandler(createRequest({
      name: '<Calsiter User>',
      email: 'customer@example.com',
      topic: 'order',
      message: 'Please help with my order.',
      website: '',
    }, '198.51.100.11'))

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ success: true })
    expect(fetchMock).toHaveBeenCalledOnce()

    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    const email = JSON.parse(String(options.body)) as {
      to: string[]
      reply_to: string
      subject: string
      html: string
    }
    expect(email.to).toEqual(['support@example.com'])
    expect(email.reply_to).toBe('customer@example.com')
    expect(email.subject).toContain('Order support')
    expect(email.html).toContain('&lt;Calsiter User&gt;')
    expect(email.html).not.toContain('<Calsiter User>')
  })

  it('sends consultation details and requires contact consent', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    vi.stubEnv('CALSITER_RESEND_API_KEY', 'test-resend-key')
    vi.stubEnv('CALSITER_RESEND_FROM_EMAIL', 'website@example.com')
    vi.stubEnv('CALSITER_CONTACT_TO_EMAIL', 'support@example.com')

    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const payload = {
      create: vi.fn().mockResolvedValue({ id: 42 }),
      update: vi.fn().mockResolvedValue({ id: 42 }),
    }

    const response = await websiteContactHandler(createRequest({
      name: 'Taylor Example',
      email: 'taylor@example.com',
      topic: 'consultation',
      company: '<Studio & Co>',
      businessWebsite: 'https://example.com',
      phone: '+1 (555) 123-4567',
      serviceInterest: 'Website Creation',
      timeframe: 'within_1_to_3_months',
      message: 'We want to make our website easier for customers to use.',
      consent: true,
      website: '',
    }, '198.51.100.31', payload))

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      success: true,
      message: 'Your consultation request has been saved. We’ll review it and follow up by email.',
    })
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(payload.create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'consultation-requests',
      data: expect.objectContaining({
        name: 'Taylor Example',
        email: 'taylor@example.com',
        company: '<Studio & Co>',
        businessWebsite: 'https://example.com',
        phone: '+1 (555) 123-4567',
        serviceInterest: 'Website Creation',
        timeframe: 'within_1_to_3_months',
        message: 'We want to make our website easier for customers to use.',
        consent: true,
        consentedAt: expect.any(String),
        source: 'homepage',
        notificationStatus: 'pending',
      }),
      overrideAccess: true,
    }))
    const createArgs = payload.create.mock.calls[0]?.[0] as { data: Record<string, unknown> }
    expect(createArgs.data).not.toHaveProperty('website')
    expect(payload.update).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'consultation-requests',
      id: 42,
      data: { notificationStatus: 'sent' },
      overrideAccess: true,
    }))

    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    const email = JSON.parse(String(options.body)) as {
      subject: string
      text: string
      html: string
    }
    expect(email.subject).toContain('Free consultation request')
    expect(email.text).toContain('Company: <Studio & Co>')
    expect(email.text).toContain('Service of interest: Website Creation')
    expect(email.text).toContain('Preferred timeframe: In 1–3 months')
    expect(email.html).toContain('&lt;Studio &amp; Co&gt;')
    expect(email.html).not.toContain('<Studio & Co>')
  })

  it('stores service discussion requests against the published service that opened the modal', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    vi.stubEnv('CALSITER_RESEND_API_KEY', 'test-resend-key')
    vi.stubEnv('CALSITER_RESEND_FROM_EMAIL', 'website@example.com')
    vi.stubEnv('CALSITER_CONTACT_TO_EMAIL', 'support@example.com')

    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const payload = {
      find: vi.fn().mockResolvedValue({
        docs: [{ id: 27, name: 'Website Creation', slug: 'website-creation', status: 'published' }],
      }),
      create: vi.fn().mockResolvedValue({ id: 61 }),
      update: vi.fn().mockResolvedValue({ id: 61 }),
    }

    const response = await websiteContactHandler(createRequest({
      name: 'Taylor Example',
      email: 'taylor@example.com',
      topic: 'service-discussion',
      serviceId: 27,
      company: 'Studio & Co',
      businessWebsite: 'https://example.com',
      phone: '+1 (555) 123-4567',
      timeframe: 'within_1_to_3_months',
      message: 'We want to discuss a new website for our business.',
      consent: true,
      website: '',
    }, '198.51.100.35', payload))

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      success: true,
      message: 'Your service discussion request has been saved. We’ll review it and follow up by email.',
    })
    expect(payload.find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'services',
      where: {
        and: [
          { id: { equals: 27 } },
          { status: { equals: 'published' } },
        ],
      },
    }))
    expect(payload.create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'service-discussion-requests',
      data: expect.objectContaining({
        name: 'Taylor Example',
        email: 'taylor@example.com',
        service: 27,
        source: 'service-page',
        timeframe: 'within_1_to_3_months',
        consent: true,
        notificationStatus: 'pending',
      }),
      overrideAccess: true,
    }))
    expect(payload.update).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'service-discussion-requests',
      id: 61,
      data: { notificationStatus: 'sent' },
      overrideAccess: true,
    }))

    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    const email = JSON.parse(String(options.body)) as { subject: string; text: string; html: string }
    expect(email.subject).toContain('Service discussion request')
    expect(email.text).toContain('Service: Website Creation')
    expect(email.html).toContain('<strong>Service:</strong> Website Creation')
  })

  it('rejects service discussion requests for services that are no longer published', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const payload = {
      find: vi.fn().mockResolvedValue({ docs: [] }),
      create: vi.fn(),
    }

    const response = await websiteContactHandler(createRequest({
      name: 'Taylor Example',
      email: 'taylor@example.com',
      topic: 'service-discussion',
      serviceId: 27,
      message: 'We want to discuss a new website for our business.',
      consent: true,
      website: '',
    }, '198.51.100.36', payload))

    expect(response.status).toBe(400)
    expect(payload.create).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('stores a free audit request without requiring a website', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    vi.stubEnv('CALSITER_RESEND_API_KEY', 'test-resend-key')
    vi.stubEnv('CALSITER_RESEND_FROM_EMAIL', 'website@example.com')
    vi.stubEnv('CALSITER_CONTACT_TO_EMAIL', 'support@example.com')

    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const payload = {
      create: vi.fn().mockResolvedValue({ id: 51 }),
      update: vi.fn().mockResolvedValue({ id: 51 }),
    }

    const response = await websiteContactHandler(createRequest({
      name: 'Taylor Example',
      email: 'taylor@example.com',
      topic: 'audit',
      company: '<Studio & Co>',
      phone: '+1 (555) 123-4567',
      auditFocus: 'seo',
      primaryGoal: 'more_qualified_leads',
      targetArea: 'Metro Manila',
      competitorUrls: 'competitor-one.com\nhttps://competitor-two.com',
      message: '',
      consent: true,
      website: '',
    }, '198.51.100.35', payload))

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      success: true,
      message: 'Your free audit request has been saved. We’ll review it and follow up by email.',
    })
    expect(payload.create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'free-audit-requests',
      data: expect.objectContaining({
        name: 'Taylor Example',
        email: 'taylor@example.com',
        businessWebsite: '',
        auditFocus: 'seo',
        primaryGoal: 'more_qualified_leads',
        targetArea: 'Metro Manila',
        competitorUrls: 'competitor-one.com\nhttps://competitor-two.com',
        consent: true,
        consentedAt: expect.any(String),
        source: 'free-audit',
        reviewStatus: 'new',
        notificationStatus: 'pending',
      }),
      overrideAccess: true,
    }))
    const auditCreateArgs = payload.create.mock.calls[0]?.[0] as { data: Record<string, unknown> }
    expect(auditCreateArgs.data.message).toBeUndefined()
    expect(payload.update).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'free-audit-requests',
      id: 51,
      data: { notificationStatus: 'sent' },
      overrideAccess: true,
    }))

    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    const email = JSON.parse(String(options.body)) as {
      subject: string
      text: string
      html: string
    }
    expect(email.subject).toContain('Free digital marketing audit request')
    expect(email.text).toContain('Review focus: SEO & search visibility')
    expect(email.text).toContain('Primary goal: Get more qualified leads')
    expect(email.text).toContain('Target area: Metro Manila')
    expect(email.text).toContain('Competitor websites:\ncompetitor-one.com\nhttps://competitor-two.com')
    expect(email.text).toContain('No additional context provided.')
    expect(email.html).toContain('&lt;Studio &amp; Co&gt;')
    expect(email.html).not.toContain('<Studio & Co>')
  })

  it('stores a paid-campaign audit without a website and links uploaded files', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    vi.stubEnv('CALSITER_RESEND_API_KEY', '')
    const formData = new FormData()
    formData.set('name', 'Taylor Example')
    formData.set('email', 'taylor@example.com')
    formData.set('topic', 'audit')
    formData.set('auditFocus', 'paid_campaigns')
    formData.set('primaryGoal', 'improve_campaign_performance')
    formData.set('paidPlatform', 'meta_ads')
    formData.set('consent', 'true')
    formData.set('website', '')
    const reportFile = new File(['report'], 'meta-report.pdf', { type: 'application/pdf' })
    Object.defineProperty(reportFile, 'arrayBuffer', {
      value: async () => new TextEncoder().encode('report').buffer,
    })
    formData.append('attachments', reportFile)

    const payload = {
      create: vi.fn()
        .mockResolvedValueOnce({ id: 72 })
        .mockResolvedValueOnce({ id: 51 }),
      update: vi.fn().mockResolvedValue({ id: 51 }),
      delete: vi.fn(),
    }

    const response = await websiteContactHandler(
      createRequest({}, '198.51.100.39', payload, formData),
    )

    expect(response.status).toBe(200)
    expect(payload.create).toHaveBeenNthCalledWith(1, expect.objectContaining({
      collection: 'audit-attachments',
      data: { alt: 'Free audit supporting file' },
      file: expect.objectContaining({
        mimetype: 'application/pdf',
        name: expect.stringMatching(/\.pdf$/),
      }),
      overrideAccess: true,
    }))
    expect(payload.create).toHaveBeenNthCalledWith(2, expect.objectContaining({
      collection: 'free-audit-requests',
      data: expect.objectContaining({
        businessWebsite: '',
        attachments: [72],
        auditFocus: 'paid_campaigns',
      }),
      overrideAccess: true,
    }))
  })

  it('rejects unsupported audit attachments before creating media or a request', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    const formData = new FormData()
    formData.set('name', 'Taylor Example')
    formData.set('email', 'taylor@example.com')
    formData.set('topic', 'audit')
    formData.set('businessWebsite', 'example.com')
    formData.set('auditFocus', 'seo')
    formData.set('primaryGoal', 'more_qualified_leads')
    formData.set('consent', 'true')
    formData.set('website', '')
    formData.append('attachments', new File(['executable'], 'payload.exe', {
      type: 'application/octet-stream',
    }))
    const payload = { create: vi.fn(), update: vi.fn() }

    const response = await websiteContactHandler(
      createRequest({}, '198.51.100.40', payload, formData),
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({
      error: 'Please check: PDF, JPG, PNG, or WebP supporting files.',
    })
    expect(payload.create).not.toHaveBeenCalled()
  })

  it('rejects free audit requests with an invalid website before storing them', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const payload = { create: vi.fn(), update: vi.fn() }

    const response = await websiteContactHandler(createRequest({
      name: 'Taylor Example',
      email: 'taylor@example.com',
      topic: 'audit',
      businessWebsite: 'javascript:alert(1)',
      auditFocus: 'seo',
      primaryGoal: 'more_qualified_leads',
      message: 'We want to improve organic traffic.',
      consent: true,
      website: '',
    }, '198.51.100.36', payload))

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({
      error: 'Please check: website to review.',
    })
    expect(payload.create).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects invalid focus-specific audit details without saving a request', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const payload = { create: vi.fn(), update: vi.fn() }

    const response = await websiteContactHandler(createRequest({
      name: 'Taylor Example',
      email: 'taylor@example.com',
      topic: 'audit',
      businessWebsite: 'example.com',
      auditFocus: 'website_experience',
      primaryGoal: 'improve_website_conversions',
      priorityPageUrl: 'javascript:alert(1)',
      message: '',
      consent: true,
      website: '',
    }, '198.51.100.37', payload))

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({
      error: 'Please check: priority page URL.',
    })
    expect(payload.create).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('requires an allowed primary goal for audit requests', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    const payload = { create: vi.fn(), update: vi.fn() }

    const response = await websiteContactHandler(createRequest({
      name: 'Taylor Example',
      email: 'taylor@example.com',
      topic: 'audit',
      businessWebsite: 'example.com',
      auditFocus: 'seo',
      primaryGoal: 'not-a-goal',
      consent: true,
      website: '',
    }, '198.51.100.38', payload))

    expect(response.status).toBe(400)
    expect(payload.create).not.toHaveBeenCalled()
  })

  it('keeps a consultation request when the email notification fails', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    vi.stubEnv('CALSITER_RESEND_API_KEY', 'test-resend-key')
    vi.stubEnv('CALSITER_RESEND_FROM_EMAIL', 'website@example.com')
    vi.stubEnv('CALSITER_CONTACT_TO_EMAIL', 'support@example.com')

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })))
    const payload = {
      create: vi.fn().mockResolvedValue({ id: 43 }),
      update: vi.fn().mockResolvedValue({ id: 43 }),
    }

    const response = await websiteContactHandler(createRequest({
      name: 'Taylor Example',
      email: 'taylor@example.com',
      topic: 'consultation',
      source: 'contact-page',
      message: 'We want to discuss a new website.',
      consent: true,
      website: '',
    }, '198.51.100.33', payload))

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      success: true,
      message: 'Your request was saved, but we could not send the email notification. The team can still review your request.',
    })
    expect(payload.create).toHaveBeenCalledOnce()
    expect(payload.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        source: 'contact-page',
        serviceInterest: 'Not sure yet',
        timeframe: 'no_fixed_timeline',
      }),
    }))
    expect(payload.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { notificationStatus: 'failed' },
    }))
  })

  it('does not send email or report success when saving a consultation fails', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    vi.stubEnv('CALSITER_RESEND_API_KEY', 'test-resend-key')
    vi.stubEnv('CALSITER_RESEND_FROM_EMAIL', 'website@example.com')
    vi.stubEnv('CALSITER_CONTACT_TO_EMAIL', 'support@example.com')
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const payload = {
      create: vi.fn().mockRejectedValue(new Error('database unavailable')),
      update: vi.fn(),
    }

    const response = await websiteContactHandler(createRequest({
      name: 'Taylor Example',
      email: 'taylor@example.com',
      topic: 'consultation',
      message: 'We want to discuss a new website.',
      consent: true,
      website: '',
    }, '198.51.100.34', payload))

    expect(response.status).toBe(503)
    expect(await response.json()).toMatchObject({ error: expect.any(String) })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(payload.update).not.toHaveBeenCalled()
  })

  it('rejects consultation requests without contact consent', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const response = await websiteContactHandler(createRequest({
      name: 'Taylor Example',
      email: 'taylor@example.com',
      topic: 'consultation',
      message: 'We want to discuss a new website.',
      consent: false,
      website: '',
    }, '198.51.100.32'))

    expect(response.status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects invalid input without calling Resend', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const response = await websiteContactHandler(createRequest({
      name: 'A',
      email: 'not-an-email',
      topic: 'unknown',
      message: 'Too short',
      website: '',
    }, '198.51.100.12'))

    expect(response.status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends an account deletion request with its account role and confirmation', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    vi.stubEnv('CALSITER_RESEND_API_KEY', 'test-resend-key')
    vi.stubEnv('CALSITER_RESEND_FROM_EMAIL', 'website@example.com')
    vi.stubEnv('CALSITER_CONTACT_TO_EMAIL', 'support@example.com')
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const response = await websiteContactHandler(createRequest({
      name: 'Customer User',
      email: 'customer@example.com',
      topic: 'account_deletion',
      accountRole: 'customer',
      confirmedDeletion: true,
      message: '',
      website: '',
    }, '198.51.100.14'))

    expect(response.status).toBe(200)
    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    const email = JSON.parse(String(options.body)) as { subject: string; text: string }
    expect(email.subject).toContain('Account deletion request')
    expect(email.text).toContain('Account type: Customer')
    expect(email.text).toContain('Deletion confirmation: Yes')
  })

  it('requires an allowed account role and explicit confirmation for deletion requests', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const response = await websiteContactHandler(createRequest({
      name: 'Customer User',
      email: 'customer@example.com',
      topic: 'account_deletion',
      accountRole: 'admin',
      confirmedDeletion: false,
      message: '',
      website: '',
    }, '198.51.100.15'))

    expect(response.status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('silently accepts honeypot submissions without sending email', async () => {
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('CALSITER_UPSTASH_REDIS_REST_TOKEN', '')
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const response = await websiteContactHandler(createRequest({
      name: 'Automated bot',
      email: 'bot@example.com',
      topic: 'general',
      message: 'This automated message should not be sent.',
      website: 'filled-in-by-bot',
    }, '198.51.100.13'))

    expect(response.status).toBe(200)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
