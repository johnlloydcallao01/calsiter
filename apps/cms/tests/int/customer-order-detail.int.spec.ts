import { describe, expect, it } from 'vitest'
import { buildCustomerOrderDetail } from '../../src/services/customerOrderDetail'
import { buildOrderPaymentSummary } from '../../src/services/orderPaymentRecovery'

describe('customer order detail', () => {
  it('populates and returns the vendor logo for the merchant header', async () => {
    const payload = {
      find: async ({ collection }: { collection: string }) => {
        if (collection === 'orders') {
          return {
            docs: [{
              id: 95,
              status: 'delivered',
              merchant: 12,
            }],
          }
        }
        if (collection === 'merchants') {
          return {
            docs: [{
              id: 12,
              outletName: 'Sample Outlet',
              vendor: {
                businessName: 'Sample Vendor',
                logo: {
                  cloudinaryURL: 'https://example.com/vendor-logo.png',
                },
              },
              contactInfo: { phone: '09123456789' },
            }],
          }
        }
        return { docs: [] }
      },
    }

    const result = await buildCustomerOrderDetail(payload as never, 7, 95)

    expect(result?.merchant).toMatchObject({
      name: 'Sample Outlet',
      logo: 'https://example.com/vendor-logo.png',
    })
  })

  it('does not count historical priority-fee transactions as order payments', () => {
    expect(buildOrderPaymentSummary('pending', [
      { transaction_type: 'priority_fee', status: 'paid', payment_method: 'gcash' },
      { transaction_type: 'order', status: 'pending', payment_method: 'card' },
    ])).toEqual({
      isPaid: false,
      paymentStatus: 'pending',
      paymentMethod: 'card',
      canResumePayment: true,
    })
  })
})
