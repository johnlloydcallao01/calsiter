import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { z } from 'zod'
import configPromise from '@payload-config'

const registrationSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(8).max(128),
}).strict()

const REQUEST_LIMIT_BYTES = 16 * 1024

function jsonResponse(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (contentLength > REQUEST_LIMIT_BYTES) {
    return jsonResponse({ error: 'This request is too large.' }, 413)
  }

  let rawBody: string
  try {
    rawBody = await request.text()
  } catch {
    return jsonResponse({ error: 'The registration request could not be read.' }, 400)
  }
  if (new TextEncoder().encode(rawBody).byteLength > REQUEST_LIMIT_BYTES) {
    return jsonResponse({ error: 'This request is too large.' }, 413)
  }

  let body: unknown
  try {
    body = JSON.parse(rawBody) as unknown
  } catch {
    return jsonResponse({ error: 'The request body must be valid JSON.' }, 400)
  }

  const parsed = registrationSchema.safeParse(body)
  if (!parsed.success) {
    return jsonResponse(
      { error: 'Enter a valid name and email, and a password of at least 8 characters.' },
      400,
    )
  }

  try {
    const payload = await getPayload({ config: configPromise })
    const user = await payload.create({
      collection: 'users',
      data: {
        ...parsed.data,
        role: 'member',
      },
      depth: 0,
      overrideAccess: true,
    })

    return jsonResponse(
      {
        user: {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
        },
      },
      201,
    )
  } catch (error: unknown) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      return jsonResponse({ error: 'An account with this email already exists.' }, 409)
    }

    console.error('[member-register] Failed to create a member account:', error)
    return jsonResponse({ error: 'Registration could not be completed. Please try again.' }, 500)
  }
}
