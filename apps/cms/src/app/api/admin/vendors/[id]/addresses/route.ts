import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { authenticateAdmin } from '@/utils/mediaLibrary'
import { getRelationshipId } from '@/utils/vendorAddressOwnership'

export const dynamic = 'force-dynamic'

const ADDRESS_TYPES = ['home', 'work', 'partner', 'billing', 'shipping', 'pickup', 'delivery'] as const
type AddressType = typeof ADDRESS_TYPES[number]

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    const vendorId = Number(id)
    if (!Number.isSafeInteger(vendorId) || vendorId <= 0) {
      return NextResponse.json({ error: 'Vendor ID must be a positive integer' }, { status: 400 })
    }

    const vendors = await payload.find({
      collection: 'vendors',
      where: { id: { equals: vendorId } },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
    const vendor = vendors.docs[0]
    if (!vendor) return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })

    const vendorUserId = getRelationshipId(vendor.user)
    if (vendorUserId === null) {
      return NextResponse.json({ error: 'Vendor has no owner account' }, { status: 409 })
    }

    const result = await payload.find({
      collection: 'addresses',
      where: { user: { equals: vendorUserId } },
      limit: 0,
      pagination: false,
      depth: 0,
      sort: '-updatedAt',
      overrideAccess: true,
    })

    const addresses = result.docs.map(address => ({
      id: Number(address.id),
      label: typeof address.label === 'string' ? address.label : '',
      formatted_address: typeof address.formatted_address === 'string' ? address.formatted_address : '',
      address_type: typeof address.address_type === 'string' ? address.address_type : '',
      locality: typeof address.locality === 'string' ? address.locality : '',
      is_default: address.is_default === true,
      is_verified: address.is_verified === true,
    }))

    return NextResponse.json({ addresses, total: addresses.length, vendorId })
  } catch (error) {
    console.error('[admin/vendors/[id]/addresses] GET error:', error)
    return NextResponse.json({ error: 'Failed to load vendor addresses' }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    const vendorId = Number(id)
    if (!Number.isSafeInteger(vendorId) || vendorId <= 0) {
      return NextResponse.json({ error: 'Vendor ID must be a positive integer' }, { status: 400 })
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Address details must be an object' }, { status: 400 })
    }

    const input = body as Record<string, unknown>
    const formattedAddress = typeof input.formatted_address === 'string' ? input.formatted_address.trim() : ''
    if (formattedAddress.length < 5) {
      return NextResponse.json({ error: 'Formatted address is required (minimum 5 characters)' }, { status: 400 })
    }

    const rawAddressType = typeof input.address_type === 'string' ? input.address_type.trim().toLowerCase() : 'home'
    if (!ADDRESS_TYPES.includes(rawAddressType as AddressType)) {
      return NextResponse.json({ error: `Address type must be one of: ${ADDRESS_TYPES.join(', ')}` }, { status: 400 })
    }

    const optionalTextFields = ['label', 'barangay', 'locality', 'postal_code'] as const
    for (const field of optionalTextFields) {
      const value = input[field]
      if (value !== undefined && value !== null && typeof value !== 'string') {
        return NextResponse.json({ error: `${field} must be a string` }, { status: 400 })
      }
    }

    const vendors = await payload.find({
      collection: 'vendors',
      where: { id: { equals: vendorId } },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
    const vendor = vendors.docs[0]
    if (!vendor) return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })

    const vendorUserId = getRelationshipId(vendor.user)
    if (vendorUserId === null) {
      return NextResponse.json({ error: 'Vendor has no owner account' }, { status: 409 })
    }

    const optionalText = (field: typeof optionalTextFields[number]) => {
      const value = input[field]
      return typeof value === 'string' ? value.trim() || null : null
    }
    const addressData = {
      user: vendorUserId,
      formatted_address: formattedAddress,
      address_type: rawAddressType as AddressType,
      label: optionalText('label'),
      barangay: optionalText('barangay'),
      locality: optionalText('locality'),
      postal_code: optionalText('postal_code'),
      country: 'Philippines',
    }

    let created
    try {
      created = await payload.create({
        collection: 'addresses',
        data: addressData,
        depth: 0,
        overrideAccess: true,
      })
    } catch (error) {
      console.error('[admin/vendors/[id]/addresses] POST create error:', error)
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Failed to create address' },
        { status: 400 },
      )
    }

    const address = {
      id: Number(created.id),
      label: typeof created.label === 'string' ? created.label : '',
      formatted_address: typeof created.formatted_address === 'string' ? created.formatted_address : formattedAddress,
      address_type: typeof created.address_type === 'string' ? created.address_type : rawAddressType,
      locality: typeof created.locality === 'string' ? created.locality : '',
      is_default: created.is_default === true,
      is_verified: created.is_verified === true,
    }

    return NextResponse.json({ address }, { status: 201 })
  } catch (error) {
    console.error('[admin/vendors/[id]/addresses] POST error:', error)
    return NextResponse.json({ error: 'Failed to create vendor address' }, { status: 500 })
  }
}
