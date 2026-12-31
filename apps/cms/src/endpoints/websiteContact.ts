import { createHash, randomUUID } from 'crypto'
import type { PayloadHandler, PayloadRequest } from 'payload'
import { createRedisClient, type RedisClient } from '@calsiter/cache/redis'

const RATE_LIMIT = 5
const RATE_WINDOW_SECONDS = 15 * 60
const MAX_NAME_LENGTH = 100
const MAX_EMAIL_LENGTH = 254
const MAX_MESSAGE_LENGTH = 5000
const MAX_COMPANY_LENGTH = 120
const MAX_BUSINESS_WEBSITE_LENGTH = 255
const MAX_PHONE_LENGTH = 32
const MAX_SERVICE_INTEREST_LENGTH = 120
const MAX_AUDIT_ATTACHMENT_COUNT = 3
const MAX_AUDIT_ATTACHMENT_SIZE = 10 * 1024 * 1024
const MAX_AUDIT_ATTACHMENT_TOTAL_SIZE = 20 * 1024 * 1024
const allowedTopics = ['general', 'consultation', 'service-discussion', 'audit', 'order', 'restaurant', 'partnership', 'account_deletion', 'other'] as const
type ContactTopic = (typeof allowedTopics)[number]
const allowedAccountRoles = ['customer', 'vendor'] as const
type AccountRole = (typeof allowedAccountRoles)[number]
const allowedConsultationTimeframes = [
  'no_fixed_timeline',
  'within_1_month',
  'within_1_to_3_months',
  'later',
] as const
type ConsultationTimeframe = (typeof allowedConsultationTimeframes)[number]
const allowedAuditFocuses = [
  'seo',
  'website_experience',
  'paid_campaigns',
  'content_brand',
  'analytics_tracking',
  'not_sure',
] as const
type AuditFocus = (typeof allowedAuditFocuses)[number]
const allowedAuditGoals = [
  'more_qualified_leads',
  'more_sales',
  'improve_local_visibility',
  'improve_website_conversions',
  'improve_campaign_performance',
  'improve_measurement',
  'not_sure',
] as const
type AuditGoal = (typeof allowedAuditGoals)[number]
const allowedPaidPlatforms = ['google_ads', 'meta_ads', 'tiktok_ads', 'linkedin_ads', 'other'] as const
type PaidPlatform = (typeof allowedPaidPlatforms)[number]
const allowedConversionGoals = [
  'lead_form',
  'phone_calls',
  'online_sales',
  'bookings',
  'other',
  'not_sure',
] as const
type ConversionGoal = (typeof allowedConversionGoals)[number]
const allowedAuditAttachmentTypes: Record<string, { extension: string; mimeType: string }> = {
  '.pdf': { extension: '.pdf', mimeType: 'application/pdf' },
  '.jpg': { extension: '.jpg', mimeType: 'image/jpeg' },
  '.jpeg': { extension: '.jpeg', mimeType: 'image/jpeg' },
  '.png': { extension: '.png', mimeType: 'image/png' },
  '.webp': { extension: '.webp', mimeType: 'image/webp' },
}

const topicLabels: Record<ContactTopic, string> = {
  general: 'General question',
  consultation: 'Free consultation request',
  'service-discussion': 'Service discussion request',
  audit: 'Free digital marketing audit request',
  order: 'Order support',
  restaurant: 'Restaurant partnership',
  partnership: 'Business partnership',
  account_deletion: 'Account deletion request',
  other: 'Other',
}

const auditFocusLabels: Record<AuditFocus, string> = {
  seo: 'SEO & search visibility',
  website_experience: 'Website experience & conversion',
  paid_campaigns: 'Paid campaigns',
  content_brand: 'Content & brand',
  analytics_tracking: 'Analytics & tracking',
  not_sure: 'Not sure yet',
}

const auditGoalLabels: Record<AuditGoal, string> = {
  more_qualified_leads: 'Get more qualified leads',
  more_sales: 'Increase sales',
  improve_local_visibility: 'Improve local visibility',
  improve_website_conversions: 'Improve website conversions',
  improve_campaign_performance: 'Improve campaign performance',
  improve_measurement: 'Understand measurement and tracking',
  not_sure: 'Not sure yet',
}

const paidPlatformLabels: Record<PaidPlatform, string> = {
  google_ads: 'Google Ads',
  meta_ads: 'Meta Ads',
  tiktok_ads: 'TikTok Ads',
  linkedin_ads: 'LinkedIn Ads',
  other: 'Other',
}

const conversionGoalLabels: Record<ConversionGoal, string> = {
  lead_form: 'Lead form submissions',
  phone_calls: 'Phone calls',
  online_sales: 'Online sales',
  bookings: 'Bookings or appointments',
  other: 'Other',
  not_sure: 'Not sure yet',
}

const consultationTimeframeLabels: Record<ConsultationTimeframe, string> = {
  no_fixed_timeline: 'No fixed timeline',
  within_1_month: 'Within a month',
  within_1_to_3_months: 'In 1–3 months',
  later: 'Later',
}

const accountRoleLabels: Record<AccountRole, string> = {
  customer: 'Customer',
  vendor: 'Vendor / restaurant',
}

type ContactRateEntry = { count: number; resetAt: number }
type ContactRateState = typeof globalThis & {
  __calsiterContactRateMap?: Map<string, ContactRateEntry>
  __calsiterContactRedis?: RedisClient | null
}

function getRedisClient(): RedisClient | null {
  const state = globalThis as ContactRateState
  if (state.__calsiterContactRedis !== undefined) return state.__calsiterContactRedis

  const url = process.env.CALSITER_UPSTASH_REDIS_REST_URL?.trim()
  const token = process.env.CALSITER_UPSTASH_REDIS_REST_TOKEN?.trim()
  state.__calsiterContactRedis = url && token
    ? createRedisClient(url, token, { keyPrefix: 'calsiter:website-contact:' })
    : null
  return state.__calsiterContactRedis
}

function hashIpAddress(ipAddress: string): string {
  return createHash('sha256').update(ipAddress).digest('hex')
}

function getClientIp(req: PayloadRequest): string {
  return (
    req.headers.get('cf-connecting-ip')?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  )
}

async function checkRateLimit(ipAddress: string): Promise<boolean> {
  const key = hashIpAddress(ipAddress)
  const redisClient = getRedisClient()

  if (redisClient) {
    const redis = redisClient.getClient()
    const count = await redis.incr(key)
    if (count === 1) await redis.expire(key, RATE_WINDOW_SECONDS)
    return count <= RATE_LIMIT
  }

  const state = globalThis as ContactRateState
  const rateMap = state.__calsiterContactRateMap ?? new Map<string, ContactRateEntry>()
  state.__calsiterContactRateMap = rateMap
  const now = Date.now()
  const existing = rateMap.get(key)

  if (!existing || now >= existing.resetAt) {
    if (rateMap.size >= 5000) {
      for (const [entryKey, entry] of rateMap) {
        if (now >= entry.resetAt) rateMap.delete(entryKey)
      }
      if (rateMap.size >= 5000) return false
    }
    rateMap.set(key, { count: 1, resetAt: now + RATE_WINDOW_SECONDS * 1000 })
    return true
  }

  if (existing.count >= RATE_LIMIT) return false
  existing.count += 1
  return true
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]!
  })
}

async function sendConsultationConfirmation({
  requestId,
  apiKey,
  fromEmail,
  fromName,
  toEmail,
  replyToEmail,
  name,
  serviceInterest,
  timeframeLabel,
}: {
  requestId: string
  apiKey: string
  fromEmail: string
  fromName: string
  toEmail: string
  replyToEmail: string
  name: string
  serviceInterest: string
  timeframeLabel: string
}): Promise<boolean> {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to: [toEmail],
        reply_to: replyToEmail,
        subject: 'We received your free consultation request',
        text: [
          `Hi ${name},`,
          '',
          'Thank you for reaching out to Calsiter. We have received your free consultation request.',
          'Our team will review the details and follow up using the contact information you provided.',
          '',
          `Service of interest: ${serviceInterest || 'Not sure yet'}`,
          `Preferred timeframe: ${timeframeLabel}`,
          '',
          'If you have any questions or additional details, reply to this email.',
          '',
          'Best,',
          'Calsiter',
        ].join('\n'),
        html: [
          '<div style="font-family:Arial,sans-serif;line-height:1.6;color:#1f2937;max-width:600px;margin:0 auto">',
          `<p>Hi ${escapeHtml(name)},</p>`,
          '<p>Thank you for reaching out to Calsiter. We have received your free consultation request.</p>',
          '<p>Our team will review the details and follow up using the contact information you provided.</p>',
          '<p><strong>Service of interest:</strong> ',
          `${escapeHtml(serviceInterest || 'Not sure yet')}</p>`,
          `<p><strong>Preferred timeframe:</strong> ${escapeHtml(timeframeLabel)}</p>`,
          '<p>If you have any questions or additional details, reply to this email.</p>',
          '<p>Best,<br>Calsiter</p>',
          '</div>',
        ].join(''),
      }),
    })

    if (!response.ok) {
      console.error(
        `[website-contact:${requestId}] Consultation confirmation email returned status ${response.status}.`,
      )
      return false
    }
    return true
  } catch (error) {
    console.error(
      `[website-contact:${requestId}] Consultation confirmation email failed:`,
      error instanceof Error ? error.message : 'Unknown error',
    )
    return false
  }
}

async function sendFreeAuditConfirmation({
  requestId,
  apiKey,
  fromEmail,
  fromName,
  toEmail,
  replyToEmail,
  name,
  focusLabel,
  goalLabel,
}: {
  requestId: string
  apiKey: string
  fromEmail: string
  fromName: string
  toEmail: string
  replyToEmail: string
  name: string
  focusLabel: string
  goalLabel: string
}): Promise<boolean> {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to: [toEmail],
        reply_to: replyToEmail,
        subject: 'We received your free digital marketing audit request',
        text: [
          `Hi ${name},`,
          '',
          'Thank you for requesting a free digital marketing audit from Calsiter.',
          'We received your request. Our team will review it and follow up by email.',
          '',
          `Review focus: ${focusLabel}`,
          `Primary goal: ${goalLabel}`,
          '',
          'If you have additional context to share, reply to this email.',
          '',
          'Best,',
          'Calsiter',
        ].join('\n'),
        html: [
          '<div style="font-family:Arial,sans-serif;line-height:1.6;color:#1f2937;max-width:600px;margin:0 auto">',
          `<p>Hi ${escapeHtml(name)},</p>`,
          '<p>Thank you for requesting a free digital marketing audit from Calsiter.</p>',
          '<p>We received your request. Our team will review it and follow up by email.</p>',
          `<p><strong>Review focus:</strong> ${escapeHtml(focusLabel)}</p>`,
          `<p><strong>Primary goal:</strong> ${escapeHtml(goalLabel)}</p>`,
          '<p>If you have additional context to share, reply to this email.</p>',
          '<p>Best,<br>Calsiter</p>',
          '</div>',
        ].join(''),
      }),
    })

    if (!response.ok) {
      console.error(
        `[website-contact:${requestId}] Free audit confirmation email returned status ${response.status}.`,
      )
      return false
    }
    return true
  } catch (error) {
    console.error(
      `[website-contact:${requestId}] Free audit confirmation email failed:`,
      error instanceof Error ? error.message : 'Unknown error',
    )
    return false
  }
}

function isEmail(value: string): boolean {
  return value.length <= MAX_EMAIL_LENGTH && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function isValidBusinessWebsite(value: string): boolean {
  if (!value || value.length > MAX_BUSINESS_WEBSITE_LENGTH) return false

  try {
    const url = new URL(value.includes('://') ? value : `https://${value}`)
    return (
      (url.protocol === 'https:' || url.protocol === 'http:') &&
      url.hostname.includes('.') &&
      !url.username &&
      !url.password
    )
  } catch {
    return false
  }
}

function isValidCompetitorList(value: string): boolean {
  if (!value) return true
  const websites = value.split(/\r?\n/).map((website) => website.trim()).filter(Boolean)
  return websites.length <= 3 && websites.every(isValidBusinessWebsite)
}

function isConsultationTimeframe(value: string): value is ConsultationTimeframe {
  return allowedConsultationTimeframes.some((timeframe) => timeframe === value)
}

async function readJsonBody(req: PayloadRequest): Promise<Record<string, unknown> | null> {
  try {
    const request = req as unknown as { json?: () => Promise<unknown>; body?: unknown }
    const body: unknown = typeof request.json === 'function'
      ? await request.json()
      : request.body
    return body && typeof body === 'object' && !Array.isArray(body)
      ? body as Record<string, unknown>
      : null
  } catch {
    return null
  }
}

async function readContactRequest(req: PayloadRequest): Promise<{
  body: Record<string, unknown>
  attachments: File[]
} | null> {
  if (!req.headers.get('content-type')?.toLowerCase().includes('multipart/form-data')) {
    const body = await readJsonBody(req)
    return body ? { body, attachments: [] } : null
  }

  try {
    const request = req as unknown as { formData?: () => Promise<FormData> }
    if (typeof request.formData !== 'function') return null

    const formData = await request.formData()
    const body: Record<string, unknown> = {}
    formData.forEach((value, key) => {
      if (key !== 'attachments' && typeof value === 'string') body[key] = value
    })
    const attachments = formData.getAll('attachments').filter(
      (value): value is File => value instanceof File && value.size > 0,
    )
    return { body, attachments }
  } catch {
    return null
  }
}

function getAuditAttachmentMimeType(file: File): string | null {
  const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
  const allowedType = allowedAuditAttachmentTypes[extension]
  if (!allowedType || (file.type && file.type !== allowedType.mimeType)) return null
  return allowedType.mimeType
}

export const websiteContactHandler: PayloadHandler = async (req: PayloadRequest): Promise<Response> => {
  const requestId = randomUUID()

  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed.' }, { status: 405 })
  }

  try {
    const clientIp = getClientIp(req)
    if (!(await checkRateLimit(clientIp))) {
      return Response.json(
        { error: 'Too many messages. Please wait a little before trying again.' },
        { status: 429 },
      )
    }

    const requestBody = await readContactRequest(req)
    if (!requestBody) {
      return Response.json({ error: 'Please submit a valid contact form.' }, { status: 400 })
    }
    const { body, attachments } = requestBody

    const honeypot = typeof body.website === 'string' ? body.website.trim() : ''
    if (honeypot) {
      return Response.json({ success: true })
    }

    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const topic = typeof body.topic === 'string' ? body.topic : ''
    const message = typeof body.message === 'string' ? body.message.trim() : ''
    const company = typeof body.company === 'string' ? body.company.trim() : ''
    const businessWebsite = typeof body.businessWebsite === 'string' ? body.businessWebsite.trim() : ''
    const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
    const serviceInterest = typeof body.serviceInterest === 'string' ? body.serviceInterest.trim() : ''
    const timeframe = typeof body.timeframe === 'string' ? body.timeframe : ''
    const serviceId = typeof body.serviceId === 'number'
      ? body.serviceId
      : typeof body.serviceId === 'string' && /^\d+$/.test(body.serviceId)
        ? Number(body.serviceId)
        : NaN
    const source = body.source === 'contact-page' ? 'contact-page' : 'homepage'
    const consent = body.consent === true || body.consent === 'true'
    const accountRole = typeof body.accountRole === 'string' ? body.accountRole : ''
    const confirmedDeletion = body.confirmedDeletion === true
    const auditFocus = typeof body.auditFocus === 'string' ? body.auditFocus : ''
    const primaryGoal = typeof body.primaryGoal === 'string' ? body.primaryGoal : ''
    const targetArea = typeof body.targetArea === 'string' ? body.targetArea.trim() : ''
    const competitorUrls = typeof body.competitorUrls === 'string' ? body.competitorUrls.trim() : ''
    const paidPlatform = typeof body.paidPlatform === 'string' ? body.paidPlatform : ''
    const priorityPageUrl = typeof body.priorityPageUrl === 'string' ? body.priorityPageUrl.trim() : ''
    const conversionGoal = typeof body.conversionGoal === 'string' ? body.conversionGoal : ''
    const analyticsTools = typeof body.analyticsTools === 'string' ? body.analyticsTools.trim() : ''
    const targetAudience = typeof body.targetAudience === 'string' ? body.targetAudience.trim() : ''

    const invalidConsultationDetails =
      topic === 'consultation' &&
      (
        !consent ||
        company.length > MAX_COMPANY_LENGTH ||
        businessWebsite.length > MAX_BUSINESS_WEBSITE_LENGTH ||
        (phone.length > 0 &&
          (phone.length > MAX_PHONE_LENGTH || !/^[+0-9()\s.-]{7,32}$/.test(phone))) ||
        serviceInterest.length > MAX_SERVICE_INTEREST_LENGTH ||
        (timeframe !== '' && !isConsultationTimeframe(timeframe))
      )
    const invalidServiceDiscussionDetails =
      topic === 'service-discussion' &&
      (
        !consent ||
        !Number.isSafeInteger(serviceId) ||
        serviceId <= 0 ||
        company.length > MAX_COMPANY_LENGTH ||
        businessWebsite.length > MAX_BUSINESS_WEBSITE_LENGTH ||
        (phone.length > 0 &&
          (phone.length > MAX_PHONE_LENGTH || !/^[+0-9()\s.-]{7,32}$/.test(phone))) ||
        (timeframe !== '' && !isConsultationTimeframe(timeframe))
      )

    const auditValidationErrors = topic === 'audit'
      ? [
          name.length < 2 || name.length > MAX_NAME_LENGTH ? 'your name' : null,
          !isEmail(email) ? 'a valid work email' : null,
          !consent ? 'contact consent' : null,
          company.length > MAX_COMPANY_LENGTH ? 'company' : null,
          businessWebsite && !isValidBusinessWebsite(businessWebsite) ? 'website to review' : null,
          !allowedAuditFocuses.includes(auditFocus as AuditFocus) ? 'audit focus' : null,
          !allowedAuditGoals.includes(primaryGoal as AuditGoal) ? 'primary goal' : null,
          targetArea.length > 255 ? 'target area' : null,
          competitorUrls.length > 800 || !isValidCompetitorList(competitorUrls)
            ? 'up to three valid competitor website URLs, one per line'
            : null,
          analyticsTools.length > 255 ? 'analytics tools' : null,
          targetAudience.length > 255 ? 'target audience' : null,
          phone.length > 0 &&
          (phone.length > MAX_PHONE_LENGTH || !/^[+0-9()\s.-]{7,32}$/.test(phone))
            ? 'phone number'
            : null,
          auditFocus === 'paid_campaigns' &&
          paidPlatform !== '' &&
          !allowedPaidPlatforms.includes(paidPlatform as PaidPlatform)
            ? 'ad platform'
            : null,
          auditFocus === 'website_experience' &&
          priorityPageUrl !== '' &&
          !isValidBusinessWebsite(priorityPageUrl)
            ? 'priority page URL'
            : null,
          auditFocus === 'website_experience' &&
          conversionGoal !== '' &&
          !allowedConversionGoals.includes(conversionGoal as ConversionGoal)
            ? 'desired conversion'
            : null,
          message.length > MAX_MESSAGE_LENGTH ? 'additional context' : null,
          attachments.length > MAX_AUDIT_ATTACHMENT_COUNT ? 'up to three supporting files' : null,
          attachments.some((file) => !getAuditAttachmentMimeType(file))
            ? 'PDF, JPG, PNG, or WebP supporting files'
            : null,
          attachments.some((file) => file.size > MAX_AUDIT_ATTACHMENT_SIZE)
            ? 'files no larger than 10 MB each'
            : null,
          attachments.reduce((total, file) => total + file.size, 0) > MAX_AUDIT_ATTACHMENT_TOTAL_SIZE
            ? 'combined file size no larger than 20 MB'
            : null,
        ].filter((field): field is string => field !== null)
      : []
    const invalidAuditDetails = topic === 'audit' && auditValidationErrors.length > 0

    if (
      name.length < 2 ||
      name.length > MAX_NAME_LENGTH ||
      !isEmail(email) ||
      !allowedTopics.includes(topic as ContactTopic) ||
      invalidConsultationDetails ||
      invalidServiceDiscussionDetails ||
      invalidAuditDetails ||
      (topic === 'account_deletion' && (
        !allowedAccountRoles.includes(accountRole as AccountRole) ||
        !confirmedDeletion
      )) ||
      (topic !== 'account_deletion' && topic !== 'audit' && message.length < 10) ||
      message.length > MAX_MESSAGE_LENGTH
    ) {
      return Response.json(
        {
          error: topic === 'audit' && auditValidationErrors.length > 0
            ? `Please check: ${auditValidationErrors.join(', ')}.`
            : 'Please check the required form fields and try again.',
        },
        { status: 400 },
      )
    }

    let serviceDiscussionService: { id: number; name: string; slug: string } | null = null
    if (topic === 'service-discussion') {
      const serviceResult = await req.payload.find({
        collection: 'services',
        depth: 0,
        limit: 1,
        overrideAccess: true,
        req,
        where: {
          and: [
            { id: { equals: serviceId } },
            { status: { equals: 'published' } },
          ],
        },
      })
      const service = serviceResult.docs[0]
      if (!service) {
        return Response.json(
          { error: 'The selected service is no longer available. Please refresh the page and try again.' },
          { status: 400 },
        )
      }
      serviceDiscussionService = {
        id: service.id,
        name: service.name,
        slug: service.slug,
      }
    }

    if (attachments.length > 0 && topic !== 'audit') {
      return Response.json({ error: 'File uploads are only accepted with free audit requests.' }, { status: 400 })
    }

    const consultationRequest = topic === 'consultation'
      ? await req.payload.create({
          collection: 'consultation-requests',
          data: {
            name,
            email,
            company: company || undefined,
            businessWebsite: businessWebsite || undefined,
            phone: phone || undefined,
            serviceInterest: serviceInterest || 'Not sure yet',
            timeframe: isConsultationTimeframe(timeframe) ? timeframe : 'no_fixed_timeline',
            message,
            consent,
            consentedAt: new Date().toISOString(),
            source,
            notificationStatus: 'pending',
          },
          overrideAccess: true,
          req,
        })
      : null
    const serviceDiscussionRequest =
      topic === 'service-discussion' && serviceDiscussionService
        ? await req.payload.create({
            collection: 'service-discussion-requests',
            data: {
              name,
              email,
              company: company || undefined,
              businessWebsite: businessWebsite || undefined,
              phone: phone || undefined,
              service: serviceDiscussionService.id,
              timeframe: isConsultationTimeframe(timeframe) ? timeframe : 'no_fixed_timeline',
              message,
              consent,
              consentedAt: new Date().toISOString(),
              source: 'service-page',
              notificationStatus: 'pending',
            },
            overrideAccess: true,
            req,
          })
        : null
    let auditRequest: { id: number } | null = null
    if (topic === 'audit') {
      const uploadedAttachmentIds: number[] = []
      try {
        for (const file of attachments) {
          const mimeType = getAuditAttachmentMimeType(file)
          if (!mimeType) throw new Error('Unsupported audit attachment type.')
          const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
          const filename = `${randomUUID()}${extension}`
          const media = await req.payload.create({
            collection: 'audit-attachments',
            data: { alt: 'Free audit supporting file' },
            file: {
              data: Buffer.from(await file.arrayBuffer()),
              mimetype: mimeType,
              name: filename,
              size: file.size,
            },
            overrideAccess: true,
            req,
          })
          uploadedAttachmentIds.push(media.id)
        }

        auditRequest = await req.payload.create({
          collection: 'free-audit-requests',
          data: {
            name,
            email,
            company: company || undefined,
            businessWebsite,
            attachments: uploadedAttachmentIds,
            phone: phone || undefined,
            auditFocus: auditFocus as AuditFocus,
            primaryGoal: primaryGoal as AuditGoal,
            targetArea: auditFocus === 'seo' ? targetArea || undefined : undefined,
            competitorUrls: competitorUrls || undefined,
            paidPlatform:
              auditFocus === 'paid_campaigns' && paidPlatform
                ? (paidPlatform as PaidPlatform)
                : undefined,
            priorityPageUrl:
              auditFocus === 'website_experience' ? priorityPageUrl || undefined : undefined,
            conversionGoal:
              auditFocus === 'website_experience' && conversionGoal
                ? (conversionGoal as ConversionGoal)
                : undefined,
            analyticsTools: auditFocus === 'analytics_tracking' ? analyticsTools || undefined : undefined,
            targetAudience: auditFocus === 'content_brand' ? targetAudience || undefined : undefined,
            message: message || undefined,
            consent,
            consentedAt: new Date().toISOString(),
            source: 'free-audit',
            reviewStatus: 'new',
            notificationStatus: 'pending',
          },
          overrideAccess: true,
          req,
        })
      } catch (error) {
        for (const attachmentId of uploadedAttachmentIds) {
          try {
            await req.payload.delete({
              collection: 'audit-attachments',
              id: attachmentId,
              overrideAccess: true,
              req,
            })
          } catch (cleanupError) {
            console.error(
              `[website-contact:${requestId}] Failed to clean up audit attachment ${attachmentId}:`,
              cleanupError instanceof Error ? cleanupError.message : 'Unknown error',
            )
          }
        }
        throw error
      }
    }
    const updateNotificationStatus = async (
      notificationStatus: 'sent' | 'failed' | 'not_configured',
    ): Promise<boolean> => {
      try {
        if (consultationRequest) {
          await req.payload.update({
            collection: 'consultation-requests',
            id: consultationRequest.id,
            data: { notificationStatus },
            overrideAccess: true,
            req,
          })
        } else if (serviceDiscussionRequest) {
          await req.payload.update({
            collection: 'service-discussion-requests',
            id: serviceDiscussionRequest.id,
            data: { notificationStatus },
            overrideAccess: true,
            req,
          })
        } else if (auditRequest) {
          await req.payload.update({
            collection: 'free-audit-requests',
            id: auditRequest.id,
            data: { notificationStatus },
            overrideAccess: true,
            req,
          })
        } else {
          return true
        }
        return true
      } catch (error) {
        console.error(
          `[website-contact:${requestId}] Request was saved, but its notification status could not be updated:`,
          error instanceof Error ? error.message : 'Unknown error',
        )
        return false
      }
    }
    const hasSavedLead = Boolean(consultationRequest || serviceDiscussionRequest || auditRequest)

    const apiKey = process.env.CALSITER_RESEND_API_KEY
    const fromEmail = process.env.CALSITER_RESEND_FROM_EMAIL
    const fromName = process.env.CALSITER_EMAIL_FROM_NAME || 'Calsiter'
    const toEmail = process.env.CALSITER_CONTACT_TO_EMAIL
    if (!apiKey || !fromEmail || !toEmail) {
      console.error(`[website-contact:${requestId}] Resend sender, recipient, or API key is not configured.`)
      if (hasSavedLead) {
        const statusUpdated = await updateNotificationStatus('not_configured')
        return Response.json({
          success: true,
          message: statusUpdated
            ? topic === 'audit'
              ? 'Your free audit request was saved, but our email notification is not configured. The team can still review your request.'
              : topic === 'service-discussion'
                ? 'Your service discussion request was saved, but our email notification is not configured. The team can still review your request.'
                : 'Your request was saved, but our email notification is not configured. The team can still review your request.'
            : topic === 'audit'
              ? 'Your free audit request was saved. We could not confirm the email notification status, but the team can still review your request.'
              : topic === 'service-discussion'
                ? 'Your service discussion request was saved. We could not confirm the email notification status, but the team can still review your request.'
                : 'Your request was saved. We could not confirm the email notification status, but the team can still review your request.',
        })
      }
      return Response.json(
        { error: 'The contact form is temporarily unavailable. Please try again later.' },
        { status: 503 },
      )
    }

    const safeName = escapeHtml(name)
    const safeEmail = escapeHtml(email)
    const messageContent = message || (
      topic === 'audit' ? 'No additional context provided.' : 'No additional details provided.'
    )
    const safeMessage = escapeHtml(messageContent).replace(/\r\n|\r|\n/g, '<br>')
    const accountRoleLabel = topic === 'account_deletion'
      ? accountRoleLabels[accountRole as AccountRole]
      : null
    const timeframeLabel = isConsultationTimeframe(timeframe)
      ? consultationTimeframeLabels[timeframe]
      : consultationTimeframeLabels.no_fixed_timeline
    const sendCustomerConfirmation = () => sendConsultationConfirmation({
      requestId,
      apiKey,
      fromEmail,
      fromName,
      toEmail: email,
      replyToEmail: toEmail,
      name,
      serviceInterest,
      timeframeLabel,
    })
    const getEmailFailureMessage = (
      statusUpdated: boolean,
      confirmationSent: boolean,
    ): string => {
      if (consultationRequest) {
        if (confirmationSent) {
          return statusUpdated
            ? 'Your request was saved and a confirmation email was sent. The team can still review your request.'
            : 'Your request was saved and a confirmation email was sent. We could not confirm the email notification status.'
        }
        return statusUpdated
          ? 'Your consultation request was saved, but we could not send a confirmation email. The team can still review your request.'
          : 'Your consultation request was saved, but we could not send a confirmation email or confirm the email notification status.'
      }
      if (auditRequest) {
        if (confirmationSent) {
          return statusUpdated
            ? 'Your free audit request was saved and a confirmation email was sent. Our team notification could not be sent, but the team can still review your request.'
            : 'Your free audit request was saved and a confirmation email was sent. We could not confirm the team notification status.'
        }
        return statusUpdated
          ? 'Your free audit request was saved, but we could not send the team notification or a confirmation email. The team can still review your request.'
          : 'Your free audit request was saved, but we could not confirm whether the team notification or confirmation email was sent.'
      }
      if (topic === 'audit') {
        return statusUpdated
          ? 'Your free audit request was saved, but we could not send the email notification. The team can still review your request.'
          : 'Your free audit request was saved, but we could not confirm the email notification status. The team can still review your request.'
      }
      if (topic === 'service-discussion') {
        return statusUpdated
          ? 'Your service discussion request was saved, but we could not send the email notification. The team can still review your request.'
          : 'Your service discussion request was saved, but we could not confirm the email notification status. The team can still review your request.'
      }
      return statusUpdated
        ? 'Your request was saved, but we could not send the email notification. The team can still review your request.'
        : 'Your request was saved, but we could not confirm the email notification status. The team can still review your request.'
    }
    const getEmailSuccessMessage = (
      statusUpdated: boolean,
      confirmationSent: boolean,
    ): string => {
      if (consultationRequest && !confirmationSent) {
        return statusUpdated
          ? 'Your consultation request was saved and sent to our team, but we could not send a confirmation email. The team can still review your request.'
          : 'Your consultation request was saved and sent to our team, but we could not send a confirmation email or confirm its status.'
      }
      if (auditRequest && !confirmationSent) {
        return statusUpdated
          ? 'Your free audit request was sent to our team, but we could not send a confirmation email. The team can still review your request.'
          : 'Your free audit request was sent to our team, but we could not send a confirmation email or confirm its status.'
      }
      if (auditRequest) {
        return statusUpdated
          ? 'Your free audit request has been saved. We’ll review it and follow up by email.'
          : 'Your free audit request was saved and sent. We could not confirm the email notification status.'
      }
      if (topic === 'service-discussion') {
        return statusUpdated
          ? 'Your service discussion request has been saved. We’ll review it and follow up by email.'
          : 'Your service discussion request was saved and sent. We could not confirm the email notification status.'
      }
      return statusUpdated
        ? 'Your consultation request has been saved. We’ll review it and follow up by email.'
        : 'Your consultation request was saved and sent. We could not confirm the email notification status.'
    }

    const consultationDetails = topic === 'consultation'
      ? [
          `Company: ${company || 'Not provided'}`,
          `Website: ${businessWebsite || 'Not provided'}`,
          `Phone: ${phone || 'Not provided'}`,
          `Service of interest: ${serviceInterest || 'Not sure yet'}`,
          `Preferred timeframe: ${timeframeLabel}`,
          'Contact consent: Yes',
        ]
      : []
    const consultationDetailsHtml = topic === 'consultation'
      ? [
          `<p><strong>Company:</strong> ${escapeHtml(company || 'Not provided')}</p>`,
          `<p><strong>Website:</strong> ${escapeHtml(businessWebsite || 'Not provided')}</p>`,
          `<p><strong>Phone:</strong> ${escapeHtml(phone || 'Not provided')}</p>`,
          `<p><strong>Service of interest:</strong> ${escapeHtml(serviceInterest || 'Not sure yet')}</p>`,
          `<p><strong>Preferred timeframe:</strong> ${escapeHtml(timeframeLabel)}</p>`,
          '<p><strong>Contact consent:</strong> Yes</p>',
        ]
      : []
    const serviceDiscussionDetails = topic === 'service-discussion'
      ? [
          `Service: ${serviceDiscussionService?.name || 'Unavailable service'}`,
          `Company: ${company || 'Not provided'}`,
          `Website: ${businessWebsite || 'Not provided'}`,
          `Phone: ${phone || 'Not provided'}`,
          `Preferred timeframe: ${timeframeLabel}`,
          'Contact consent: Yes',
        ]
      : []
    const serviceDiscussionDetailsHtml = topic === 'service-discussion'
      ? [
          `<p><strong>Service:</strong> ${escapeHtml(serviceDiscussionService?.name || 'Unavailable service')}</p>`,
          `<p><strong>Company:</strong> ${escapeHtml(company || 'Not provided')}</p>`,
          `<p><strong>Website:</strong> ${escapeHtml(businessWebsite || 'Not provided')}</p>`,
          `<p><strong>Phone:</strong> ${escapeHtml(phone || 'Not provided')}</p>`,
          `<p><strong>Preferred timeframe:</strong> ${escapeHtml(timeframeLabel)}</p>`,
          '<p><strong>Contact consent:</strong> Yes</p>',
        ]
      : []
    const auditFocusLabel = topic === 'audit'
      ? auditFocusLabels[auditFocus as AuditFocus]
      : null
    const auditGoalLabel = topic === 'audit'
      ? auditGoalLabels[primaryGoal as AuditGoal]
      : null
    const paidPlatformLabel =
      topic === 'audit' &&
      auditFocus === 'paid_campaigns' &&
      allowedPaidPlatforms.includes(paidPlatform as PaidPlatform)
      ? paidPlatformLabels[paidPlatform as PaidPlatform]
      : null
    const conversionGoalLabel =
      topic === 'audit' &&
      auditFocus === 'website_experience' &&
      allowedConversionGoals.includes(conversionGoal as ConversionGoal)
      ? conversionGoalLabels[conversionGoal as ConversionGoal]
      : null
    const auditDetails = topic === 'audit'
      ? [
          `Company: ${company || 'Not provided'}`,
          `Website: ${businessWebsite || 'Not provided'}`,
          ...(attachments.length > 0 ? [`Supporting files: ${attachments.length} attached to the CMS request`] : []),
          `Review focus: ${auditFocusLabel}`,
          `Primary goal: ${auditGoalLabel}`,
          `Phone: ${phone || 'Not provided'}`,
          ...(auditFocus === 'seo' && targetArea ? [`Target area: ${targetArea}`] : []),
          ...(competitorUrls ? [`Competitor websites:\n${competitorUrls}`] : []),
          ...(paidPlatformLabel ? [`Paid platform: ${paidPlatformLabel}`] : []),
          ...(auditFocus === 'website_experience' && priorityPageUrl
            ? [`Priority page: ${priorityPageUrl}`]
            : []),
          ...(conversionGoalLabel ? [`Conversion goal: ${conversionGoalLabel}`] : []),
          ...(auditFocus === 'analytics_tracking' && analyticsTools
            ? [`Analytics tools: ${analyticsTools}`]
            : []),
          ...(auditFocus === 'content_brand' && targetAudience
            ? [`Target audience: ${targetAudience}`]
            : []),
          'Contact consent: Yes',
        ]
      : []
    const auditDetailsHtml = topic === 'audit'
      ? [
          `<p><strong>Company:</strong> ${escapeHtml(company || 'Not provided')}</p>`,
          `<p><strong>Website:</strong> ${escapeHtml(businessWebsite || 'Not provided')}</p>`,
          ...(attachments.length > 0
            ? [`<p><strong>Supporting files:</strong> ${attachments.length} attached to the CMS request</p>`]
            : []),
          `<p><strong>Review focus:</strong> ${escapeHtml(auditFocusLabel || '')}</p>`,
          `<p><strong>Primary goal:</strong> ${escapeHtml(auditGoalLabel || '')}</p>`,
          `<p><strong>Phone:</strong> ${escapeHtml(phone || 'Not provided')}</p>`,
          ...(auditFocus === 'seo' && targetArea
            ? [`<p><strong>Target area:</strong> ${escapeHtml(targetArea)}</p>`]
            : []),
          ...(competitorUrls
            ? [`<p><strong>Competitor websites:</strong><br>${escapeHtml(competitorUrls).replace(/\r\n|\r|\n/g, '<br>')}</p>`]
            : []),
          ...(paidPlatformLabel
            ? [`<p><strong>Paid platform:</strong> ${escapeHtml(paidPlatformLabel)}</p>`]
            : []),
          ...(auditFocus === 'website_experience' && priorityPageUrl
            ? [`<p><strong>Priority page:</strong> ${escapeHtml(priorityPageUrl)}</p>`]
            : []),
          ...(conversionGoalLabel
            ? [`<p><strong>Conversion goal:</strong> ${escapeHtml(conversionGoalLabel)}</p>`]
            : []),
          ...(auditFocus === 'analytics_tracking' && analyticsTools
            ? [`<p><strong>Analytics tools:</strong> ${escapeHtml(analyticsTools)}</p>`]
            : []),
          ...(auditFocus === 'content_brand' && targetAudience
            ? [`<p><strong>Target audience:</strong> ${escapeHtml(targetAudience)}</p>`]
            : []),
          '<p><strong>Contact consent:</strong> Yes</p>',
        ]
      : []
    const sendSavedLeadConfirmation = () => {
      if (consultationRequest) return sendCustomerConfirmation()
      if (auditRequest) {
        return sendFreeAuditConfirmation({
          requestId,
          apiKey,
          fromEmail,
          fromName,
          toEmail: email,
          replyToEmail: toEmail,
          name,
          focusLabel: auditFocusLabel || 'Not sure yet',
          goalLabel: auditGoalLabel || 'Not sure yet',
        })
      }
      return Promise.resolve(false)
    }

    let resendResponse: Response
    try {
      resendResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          from: `${fromName} <${fromEmail}>`,
          to: [toEmail],
          reply_to: email,
          subject: `Calsiter website contact: ${topicLabels[topic as ContactTopic]}`,
          text: [
            `Name: ${name}`,
            `Email: ${email}`,
            `Topic: ${topicLabels[topic as ContactTopic]}`,
            ...consultationDetails,
            ...serviceDiscussionDetails,
            ...auditDetails,
            ...(accountRoleLabel ? [`Account type: ${accountRoleLabel}`, 'Deletion confirmation: Yes'] : []),
            '',
            messageContent,
          ].join('\n'),
          html: [
            '<h2>New Calsiter website message</h2>',
            `<p><strong>Name:</strong> ${safeName}</p>`,
            `<p><strong>Email:</strong> ${safeEmail}</p>`,
            `<p><strong>Topic:</strong> ${topicLabels[topic as ContactTopic]}</p>`,
            ...consultationDetailsHtml,
            ...serviceDiscussionDetailsHtml,
            ...auditDetailsHtml,
            ...(accountRoleLabel
              ? [
                  `<p><strong>Account type:</strong> ${accountRoleLabel}</p>`,
                  '<p><strong>Deletion confirmation:</strong> Yes</p>',
                ]
              : []),
            `<p><strong>Message:</strong><br>${safeMessage}</p>`,
          ].join(''),
        }),
      })
    } catch (error) {
      if (hasSavedLead) {
        console.error(
          `[website-contact:${requestId}] Resend request failed:`,
          error instanceof Error ? error.message : 'Unknown error',
        )
        const confirmationSent = hasSavedLead
          ? await sendSavedLeadConfirmation()
          : false
        const statusUpdated = await updateNotificationStatus('failed')
        return Response.json({
          success: true,
          message: getEmailFailureMessage(statusUpdated, confirmationSent),
        })
      }
      throw error
    }

    if (!resendResponse.ok) {
      console.error(`[website-contact:${requestId}] Resend returned status ${resendResponse.status}.`)
      if (hasSavedLead) {
        const confirmationSent = hasSavedLead
          ? await sendSavedLeadConfirmation()
          : false
        const statusUpdated = await updateNotificationStatus('failed')
        return Response.json({
          success: true,
          message: getEmailFailureMessage(statusUpdated, confirmationSent),
        })
      }
      return Response.json(
        { error: 'We could not send your message right now. Please try again later.' },
        { status: 502 },
      )
    }

    if (hasSavedLead) {
      const confirmationSent = consultationRequest || auditRequest
        ? await sendSavedLeadConfirmation()
        : true
      const statusUpdated = await updateNotificationStatus(confirmationSent ? 'sent' : 'failed')
      return Response.json({
        success: true,
        message: getEmailSuccessMessage(statusUpdated, confirmationSent),
      })
    }

    return Response.json({ success: true, message: 'Your message has been sent.' })
  } catch (error) {
    console.error(
      `[website-contact:${requestId}] Request failed:`,
      error instanceof Error ? error.message : 'Unknown error',
    )
    return Response.json(
      { error: 'The contact form is temporarily unavailable. Please try again later.' },
      { status: 503 },
    )
  }
}
