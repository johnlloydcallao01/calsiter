'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useCart } from '@/contexts/CartContext';
import { ConsultationRequestModal } from '@/components/ConsultationRequestModal';

/**
 * Mobile app-like sticky footer navigation
 * Only visible on mobile devices (hidden on tablet and desktop)
 */
export function MobileFooter() {
  const router = useRouter();
  const pathname = usePathname();
  const [quantity, setQuantity] = useState(1);
  const [showProductCartBar, setShowProductCartBar] = useState(false);
  const [productDetailHasInvalidModifiers, setProductDetailHasInvalidModifiers] = useState(false);
  const isProductPage = pathname.startsWith('/merchant/') && pathname.split('/').length === 4;
  const { addToCart, items } = useCart();

  useEffect(() => {
    setShowProductCartBar(false);
  }, [pathname]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const anyWindow = window as any;
    if (typeof anyWindow.__calsiterProductDetailHasInvalidModifiers === 'boolean') {
      setProductDetailHasInvalidModifiers(anyWindow.__calsiterProductDetailHasInvalidModifiers);
    }
    const handler = (event: Event) => {
      try {
        const custom = event as CustomEvent;
        const detail = (custom as any).detail;
        if (detail && typeof detail.hasInvalidModifiers === 'boolean') {
          setProductDetailHasInvalidModifiers(detail.hasInvalidModifiers);
        }
      } catch {}
    };
    window.addEventListener('calsiter:productDetail:validation', handler as EventListener);
    return () => {
      window.removeEventListener('calsiter:productDetail:validation', handler as EventListener);
    };
  }, []);

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
      minimumFractionDigits: 2,
    }).format(Number.isFinite(value) ? value : 0);

  const navigationItems = [
    {
      id: 'home',
      label: 'Home',
      icon: <i className="fa fa-home text-lg"></i>,
      path: '/',
    },
    {
      id: 'services',
      label: 'Services',
      icon: <i className="fa fa-briefcase text-lg"></i>,
      path: '/services',
    },
    {
      id: 'consult',
      label: 'Consult',
      icon: <i className="fa fa-comments text-lg"></i>,
      path: '/contact-us',
      isPrimary: true,
    },
    {
      id: 'portfolios',
      label: 'Portfolios',
      icon: <i className="fa fa-folder-open text-lg"></i>,
      path: '/portfolios',
    },
    {
      id: 'menu',
      label: 'Menu',
      icon: <i className="fa fa-layer-group text-lg"></i>,
      path: '/menu',
    },
  ];

  const handleNavigation = (path: string) => {
    router.push(path as any);
  };

  const isActive = (path: string) => {
    if (path === '/') {
      return pathname === '/';
    }
    return pathname.startsWith(path);
  };

  let currentMerchantId: number | null = null;
  let currentProductId: number | null = null;

  if (isProductPage) {
    const parts = pathname.split('/').filter(Boolean);
    const idx = parts.indexOf('merchant');
    const slugId = idx >= 0 && parts[idx + 1] ? parts[idx + 1] : '';
    const productSlugId = idx >= 0 && parts[idx + 2] ? parts[idx + 2] : '';
    const merchantIdParsed = slugId ? Number(slugId.split('-').pop() || '') : NaN;
    const productIdParsed = productSlugId
      ? Number(productSlugId.split('-').pop() || '')
      : NaN;
    if (!Number.isNaN(merchantIdParsed) && merchantIdParsed) {
      currentMerchantId = merchantIdParsed;
    }
    if (!Number.isNaN(productIdParsed) && productIdParsed) {
      currentProductId = productIdParsed;
    }
  }

  let productQuantity = 0;
  let productSubtotal = 0;
  let merchantName = '';

  if (currentMerchantId && currentProductId) {
    for (const item of items) {
      if (item.merchant === currentMerchantId && item.product === currentProductId) {
        productQuantity += item.quantity;
        productSubtotal += item.subtotal;
        if (!merchantName && item.merchantName) {
          merchantName = item.merchantName;
        }
      }
    }
  }

  return (
    <div
      data-theme-surface="mobile-footer"
      className="fixed bottom-0 left-0 right-0 z-50 h-[55px] border-t border-gray-200 bg-white md:hidden"
    >
      {isProductPage && showProductCartBar && productQuantity > 0 ? (
        <div className="flex items-center justify-center h-full px-4">
          <button
            type="button"
            className="w-full flex items-center justify-between rounded-full bg-rose-700 px-4 py-2 text-sm font-semibold text-white shadow-md hover:bg-rose-800"
            onClick={() => {
              if (currentMerchantId) {
                router.push(`/carts/${currentMerchantId}` as any);
              } else {
                router.push('/carts' as any);
              }
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full border border-white flex items-center justify-center text-xs font-semibold">
                {productQuantity}
              </div>
              <div className="flex flex-col text-left">
                <span className="text-sm font-semibold">View your cart</span>
                {merchantName && (
                  <span className="text-[11px] opacity-90 line-clamp-1">{merchantName}</span>
                )}
              </div>
            </div>
            <span className="text-sm font-semibold">
              {formatCurrency(productSubtotal)}
            </span>
          </button>
        </div>
      ) : isProductPage ? (
        <div className="flex items-center justify-between h-full px-4 gap-4">
          <div className="flex items-center">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-300 text-gray-700"
            >
              <span className="text-lg leading-none">−</span>
            </button>
            <span className="mx-3 text-base font-medium text-gray-900">{quantity}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQuantity((prev) => Math.min(99, prev + 1))}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-300 text-gray-700"
            >
              <span className="text-lg leading-none">+</span>
            </button>
          </div>
          <button
            type="button"
            disabled={productDetailHasInvalidModifiers}
            className="h-11 flex-1 rounded-full bg-rose-700 text-center text-sm font-semibold text-white shadow-md transition-colors hover:bg-rose-800 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
            onClick={async () => {
              if (productDetailHasInvalidModifiers) {
                return;
              }
              setShowProductCartBar(true);
              const globalHandler =
                typeof window !== 'undefined'
                  ? (window as any).__calsiterProductDetailAddToCart
                  : null;
              if (typeof globalHandler === 'function') {
                try {
                  await globalHandler(quantity);
                  return;
                } catch {}
              }
              try {
                const parts = pathname.split('/').filter(Boolean);
                const idx = parts.indexOf('merchant');
                const slugId = idx >= 0 && parts[idx + 1] ? parts[idx + 1] : '';
                const productSlugId = idx >= 0 && parts[idx + 2] ? parts[idx + 2] : '';
                const merchantId = slugId ? Number(slugId.split('-').pop() || '') : NaN;
                const productId = productSlugId
                  ? Number(productSlugId.split('-').pop() || '')
                  : NaN;
                if (!merchantId || Number.isNaN(merchantId)) return;
                if (!productId || Number.isNaN(productId)) return;

                const API_BASE =
                  process.env.NEXT_PUBLIC_CALSITER_API_URL || 'http://localhost:3006/api';
                const headers: Record<string, string> = {
                  'Content-Type': 'application/json',
                };
                const apiKey = process.env.NEXT_PUBLIC_CALSITER_PAYLOAD_API_KEY;
                if (apiKey) headers['Authorization'] = `users API-Key ${apiKey}`;

                const url = `${API_BASE}/merchant-products?where[merchant_id][equals]=${merchantId}&where[product_id][equals]=${productId}&limit=1`;
                const res = await fetch(url, { headers, cache: 'no-store' });
                if (!res.ok) return;
                const data = await res.json();
                const doc =
                  Array.isArray(data?.docs) && data.docs.length > 0 ? data.docs[0] : null;
                const merchantProductId =
                  (doc && (typeof doc.id === 'number' ? doc.id : Number(doc.id))) || null;
                if (!merchantProductId) return;

                await addToCart({
                  merchantId,
                  productId,
                  merchantProductId,
                  quantity,
                  priceAtAdd: doc?.price ?? 0,
                  compareAtPrice: doc?.compareAtPrice ?? null,
                });
              } catch {}
            }}
          >
            Add to cart
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-around h-full px-1">
          {navigationItems.map((item) => {
            if (item.isPrimary) {
              return (
                <ConsultationRequestModal
                  key={item.id}
                  renderTrigger={(openModal) => (
                    <button
                      type="button"
                      onClick={openModal}
                      className="relative flex flex-col items-center justify-center transition-all duration-200"
                      aria-label={item.label}
                    >
                      <div className="flex flex-col items-center justify-center -mt-2">
                        <div
                          className={`relative flex h-10 w-10 items-center justify-center rounded-full border bg-white shadow-lg ${
                            isActive(item.path)
                              ? 'border-gray-300 bg-gray-100 text-gray-900'
                              : 'border-gray-200 text-gray-600'
                          }`}
                        >
                          {item.icon}
                        </div>
                        <span
                          className={`mt-1 text-xs font-medium leading-none ${
                            isActive(item.path)
                              ? 'font-semibold text-gray-900'
                              : 'text-gray-600'
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                    </button>
                  )}
                />
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigation(item.path)}
                className="flex flex-col items-center justify-center p-1 transition-all duration-200"
                aria-label={item.label}
              >
                <div
                  className={`mb-1 ${
                    isActive(item.path) ? 'text-gray-900' : 'text-gray-600'
                  }`}
                >
                  {item.icon}
                </div>
                <span
                  className={`text-xs font-medium leading-none ${
                    isActive(item.path)
                      ? 'font-semibold text-gray-900'
                      : 'text-gray-600'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
