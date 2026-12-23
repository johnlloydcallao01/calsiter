import type { Payload } from 'payload'

export function getRelationshipId(value: unknown): number | null {
  const rawId =
    value && typeof value === 'object' && 'id' in value
      ? (value as Record<string, unknown>).id
      : value
  const id = typeof rawId === 'number' ? rawId : typeof rawId === 'string' ? Number(rawId) : NaN
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export async function getVendorUserId(payload: Payload, vendorId: number): Promise<number | null> {
  const vendor = await payload.findByID({
    collection: 'vendors',
    id: vendorId,
    depth: 1,
    overrideAccess: true,
  })
  return getRelationshipId(vendor.user)
}

export async function addressBelongsToUser(payload: Payload, userId: number, addressId: number): Promise<boolean> {
  const result = await payload.find({
    collection: 'addresses',
    where: {
      and: [
        { id: { equals: addressId } },
        { user: { equals: userId } },
      ],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return result.docs.length > 0
}
