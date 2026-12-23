'use client'

import React, { useEffect, useId, useRef, useState } from 'react'
import { Building, Mail, Store, ShieldCheck, AlertCircle, RefreshCw, Phone, MapPin, Clock, Tag, Plus, Image as ImageIcon } from '@/components/ui/IconWrapper'
import { MediaUploader } from '@/components/cms/MediaUploader'
import { isVacationModeActive } from '@/lib/merchant-vacation'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const
const TIMEZONE = 'Asia/Manila'

type MerchantDoc = {
  id: number
  outletName: string
  vendor: number | { id: number; businessName: string }
  contactInfo?: { phone?: string; email?: string; managerName?: string; managerPhone?: string } | null
  isActive?: boolean
  isAcceptingOrders?: boolean
  vacationMode?: boolean
  vacationModeEndsAt?: string | null
  is_currently_delivering?: boolean
  merchant_categories?: any[]
  activeAddress?: any
  operatingHours?: any
  media?: { thumbnail?: any; storeFrontImage?: any }
}

type VendorAddressOption = {
  id: number
  label: string
  formatted_address: string
  address_type: string
  locality: string
  is_default: boolean
  is_verified: boolean
}

type VendorAddressDraft = {
  label: string
  formatted_address: string
  address_type: string
  barangay: string
  locality: string
  postal_code: string
}

const ADDRESS_TYPE_OPTIONS = [
  { label: 'Home', value: 'home' },
  { label: 'Work', value: 'work' },
  { label: 'Partner', value: 'partner' },
  { label: 'Billing', value: 'billing' },
  { label: 'Shipping', value: 'shipping' },
  { label: 'Pickup', value: 'pickup' },
  { label: 'Delivery', value: 'delivery' },
] as const

const EMPTY_VENDOR_ADDRESS_DRAFT: VendorAddressDraft = {
  label: '',
  formatted_address: '',
  address_type: 'home',
  barangay: '',
  locality: '',
  postal_code: '',
}

function relationId(value: unknown): string {
  const rawId = value && typeof value === 'object' && 'id' in value
    ? (value as Record<string, unknown>).id
    : value
  return rawId == null ? '' : String(rawId)
}

function addressOptionLabel(address: VendorAddressOption): string {
  return [
    address.label || address.address_type.replace(/_/g, ' '),
    address.formatted_address,
    address.locality,
    address.is_default ? 'Default' : '',
    address.is_verified ? 'Verified' : '',
  ].filter(Boolean).join(' · ') || `Address #${address.id}`
}

function parseVendorAddressOption(raw: unknown): VendorAddressOption | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Record<string, unknown>
  const id = Number(item.id)
  if (!Number.isSafeInteger(id) || id <= 0) return null
  return {
    id,
    label: typeof item.label === 'string' ? item.label : '',
    formatted_address: typeof item.formatted_address === 'string' ? item.formatted_address : '',
    address_type: typeof item.address_type === 'string' ? item.address_type : '',
    locality: typeof item.locality === 'string' ? item.locality : '',
    is_default: item.is_default === true,
    is_verified: item.is_verified === true,
  }
}

function ActiveAddressCombobox({
  value,
  options,
  loading,
  error,
  disabled,
  fallbackLabel,
  resetKey,
  onCreateAddress,
  onChange,
}: {
  value: string
  options: VendorAddressOption[]
  loading: boolean
  error: string | null
  disabled: boolean
  fallbackLabel: string
  resetKey: string
  onCreateAddress: (vendorId: string, address: VendorAddressDraft) => Promise<VendorAddressOption>
  onChange: (value: string) => void
}) {
  const listboxId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const searchBoxRef = useRef<HTMLDivElement>(null)
  const resetKeyRef = useRef(resetKey)
  resetKeyRef.current = resetKey
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [addingAddress, setAddingAddress] = useState(false)
  const [creatingAddress, setCreatingAddress] = useState(false)
  const [createAddressError, setCreateAddressError] = useState<string | null>(null)
  const [addressDraft, setAddressDraft] = useState<VendorAddressDraft>({ ...EMPTY_VENDOR_ADDRESS_DRAFT })
  const addressInputClass = 'mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#eba236] focus:outline-none focus:ring-2 focus:ring-[#eba236]/20 dark:border-[#262626] dark:bg-[#0a0a0a] dark:text-white'
  const selectedAddress = options.find(address => String(address.id) === value)
  const searchTerm = query.trim().toLowerCase()
  const filteredOptions = options.filter(address => [
    address.label,
    address.formatted_address,
    address.address_type.replace(/_/g, ' '),
    address.locality,
    address.is_default ? 'default' : '',
    address.is_verified ? 'verified' : '',
    address.id,
  ].join(' ').toLowerCase().includes(searchTerm))
  const activeOption = filteredOptions[activeIndex]
  const selectedAddressLabel = selectedAddress ? addressOptionLabel(selectedAddress) : fallbackLabel

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
        setQuery('')
        setAddingAddress(false)
      }
    }
    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => document.removeEventListener('mousedown', closeOnOutsideClick)
  }, [])

  useEffect(() => {
    setOpen(false)
    setQuery('')
    setActiveIndex(0)
    setAddingAddress(false)
    setCreateAddressError(null)
    setAddressDraft({ ...EMPTY_VENDOR_ADDRESS_DRAFT })
  }, [resetKey])

  useEffect(() => {
    if (!open || addingAddress || !searchBoxRef.current) return
    const searchBox = searchBoxRef.current
    searchBox.focus()
    const selection = window.getSelection()
    const range = document.createRange()
    range.selectNodeContents(searchBox)
    range.collapse(false)
    selection?.removeAllRanges()
    selection?.addRange(range)
  }, [open, addingAddress])

  const openPicker = () => {
    if (disabled) return
    setOpen(true)
    setQuery('')
    setActiveIndex(0)
  }

  const selectAddress = (nextValue: string) => {
    onChange(nextValue)
    setQuery('')
    setOpen(false)
    setActiveIndex(0)
  }

  const submitNewAddress = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formattedAddress = addressDraft.formatted_address.trim()
    if (formattedAddress.length < 5) {
      setCreateAddressError('Enter an address with at least 5 characters.')
      return
    }

    setCreatingAddress(true)
    setCreateAddressError(null)
    try {
      const created = await onCreateAddress(resetKey, {
        ...addressDraft,
        label: addressDraft.label.trim(),
        formatted_address: formattedAddress,
        barangay: addressDraft.barangay.trim(),
        locality: addressDraft.locality.trim(),
        postal_code: addressDraft.postal_code.trim(),
      })
      if (resetKeyRef.current !== resetKey) return
      selectAddress(String(created.id))
      setAddingAddress(false)
      setAddressDraft({ ...EMPTY_VENDOR_ADDRESS_DRAFT })
    } catch (error) {
      if (resetKeyRef.current === resetKey) {
        setCreateAddressError(error instanceof Error ? error.message : 'Failed to create address.')
      }
    } finally {
      setCreatingAddress(false)
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        openPicker()
      } else {
        setActiveIndex(index => filteredOptions.length === 0 ? 0 : Math.min(index + 1, filteredOptions.length - 1))
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        setQuery('')
        setActiveIndex(Math.max(filteredOptions.length - 1, 0))
      } else {
        setActiveIndex(index => filteredOptions.length === 0 ? 0 : index <= 0 ? filteredOptions.length - 1 : index - 1)
      }
    } else if (event.key === 'Enter' && open && activeOption) {
      event.preventDefault()
      selectAddress(String(activeOption.id))
    } else if ((event.key === 'Enter' || event.key === ' ') && !open) {
      event.preventDefault()
      openPicker()
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      if (addingAddress) {
        setAddingAddress(false)
        setCreateAddressError(null)
      } else {
        setOpen(false)
        setQuery('')
        setActiveIndex(0)
      }
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative"
      onBlur={event => {
        if (!containerRef.current?.contains(event.relatedTarget as Node | null)) {
          setOpen(false)
          setQuery('')
          setAddingAddress(false)
        }
      }}
    >
      <div className="relative">
        {open ? (
          <div className="relative">
            <div
              id="merchant-active-address-search"
              ref={searchBoxRef}
              role="combobox"
              aria-labelledby="merchant-active-address-label"
              aria-autocomplete="list"
              aria-expanded={!addingAddress}
              aria-controls={!addingAddress ? listboxId : undefined}
              aria-activedescendant={!addingAddress && activeOption ? `${listboxId}-option-${activeOption.id}` : undefined}
              contentEditable={!addingAddress}
              suppressContentEditableWarning
              spellCheck={false}
              tabIndex={0}
              onInput={event => {
                setQuery(event.currentTarget.textContent || '')
                setActiveIndex(0)
              }}
              onKeyDown={handleKeyDown}
              className="mt-1 min-h-[42px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 pr-10 text-sm text-gray-900 focus:border-[#eba236] focus:outline-none focus:ring-2 focus:ring-[#eba236]/20 dark:border-[#262626] dark:bg-[#0a0a0a] dark:text-white"
            />
            {!query && !addingAddress && (
              <span className="pointer-events-none absolute left-3 top-1/2 mt-0.5 -translate-y-1/2 text-sm text-gray-400">
                Type to search addresses
              </span>
            )}
          </div>
        ) : (
          <div
            id="merchant-active-address-search"
            role="combobox"
            aria-labelledby="merchant-active-address-label"
            aria-expanded={false}
            aria-haspopup="listbox"
            tabIndex={disabled ? -1 : 0}
            onFocus={openPicker}
            onClick={openPicker}
            onKeyDown={handleKeyDown}
            className={`mt-1 flex min-h-[42px] w-full items-center rounded-lg border border-gray-200 bg-white px-3 py-2.5 pr-10 text-sm text-gray-900 focus:border-[#eba236] focus:outline-none focus:ring-2 focus:ring-[#eba236]/20 dark:border-[#262626] dark:bg-[#0a0a0a] dark:text-white ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
          >
            <span className="truncate">{selectedAddressLabel || 'Select a vendor first'}</span>
          </div>
        )}
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true">
          <svg className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M5.22 7.22a.75.75 0 0 1 1.06 0L10 10.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
          </svg>
        </span>
      </div>
      {open && !disabled && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-[#262626] dark:bg-[#171717]">
          {addingAddress ? (
            <form
              onSubmit={event => void submitNewAddress(event)}
              onKeyDown={event => {
                if (event.key === 'Escape') {
                  event.preventDefault()
                  setAddingAddress(false)
                  setCreateAddressError(null)
                }
              }}
              autoComplete="off"
              className="max-h-[min(70vh,32rem)] space-y-3 overflow-y-auto p-4"
            >
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Add an address</h3>
                <p className="mt-1 text-xs text-gray-500 dark:text-[#a1a1aa]">It will be saved to this vendor owner's address book and selected for the merchant.</p>
              </div>
              {createAddressError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-900/20 dark:text-red-300">{createAddressError}</p>}
              <div>
                <label htmlFor="new-vendor-address-formatted" className="text-xs font-medium text-gray-700 dark:text-[#a1a1aa]">Address *</label>
                <textarea
                  id="new-vendor-address-formatted"
                  required
                  minLength={5}
                  rows={3}
                  value={addressDraft.formatted_address}
                  onChange={event => setAddressDraft(current => ({ ...current, formatted_address: event.target.value }))}
                  placeholder="Street, barangay, city, province"
                  autoComplete="off"
                  spellCheck={false}
                  className={addressInputClass}
                  autoFocus
                />
                <p className="mt-1 text-[11px] text-gray-400">The CMS will geocode this address when possible.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-vendor-address-type" className="text-xs font-medium text-gray-700 dark:text-[#a1a1aa]">Type</label>
                  <select
                    id="new-vendor-address-type"
                    value={addressDraft.address_type}
                    onChange={event => setAddressDraft(current => ({ ...current, address_type: event.target.value }))}
                    className={addressInputClass}
                  >
                    {ADDRESS_TYPE_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="new-vendor-address-label" className="text-xs font-medium text-gray-700 dark:text-[#a1a1aa]">Label</label>
                  <input
                    id="new-vendor-address-label"
                    value={addressDraft.label}
                    onChange={event => setAddressDraft(current => ({ ...current, label: event.target.value }))}
                    placeholder="e.g. Main store"
                    autoComplete="off"
                    className={addressInputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="new-vendor-address-barangay" className="text-xs font-medium text-gray-700 dark:text-[#a1a1aa]">Barangay</label>
                  <input
                    id="new-vendor-address-barangay"
                    value={addressDraft.barangay}
                    onChange={event => setAddressDraft(current => ({ ...current, barangay: event.target.value }))}
                    autoComplete="off"
                    className={addressInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="new-vendor-address-locality" className="text-xs font-medium text-gray-700 dark:text-[#a1a1aa]">City / municipality</label>
                  <input
                    id="new-vendor-address-locality"
                    value={addressDraft.locality}
                    onChange={event => setAddressDraft(current => ({ ...current, locality: event.target.value }))}
                    autoComplete="off"
                    className={addressInputClass}
                  />
                </div>
                <div>
                  <label htmlFor="new-vendor-address-postal" className="text-xs font-medium text-gray-700 dark:text-[#a1a1aa]">Postal code</label>
                  <input
                    id="new-vendor-address-postal"
                    value={addressDraft.postal_code}
                    onChange={event => setAddressDraft(current => ({ ...current, postal_code: event.target.value }))}
                    autoComplete="off"
                    className={addressInputClass}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-gray-100 pt-3 dark:border-[#262626]">
                <button
                  type="button"
                  onClick={() => {
                    setAddingAddress(false)
                    setCreateAddressError(null)
                  }}
                  disabled={creatingAddress}
                  className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 dark:border-[#262626] dark:text-[#a1a1aa] dark:hover:bg-[#262626]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={creatingAddress}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#eba236] px-3 py-2 text-xs font-semibold text-white hover:bg-[#c88a20] disabled:opacity-50"
                >
                  {creatingAddress ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                  {creatingAddress ? 'Saving...' : 'Create address'}
                </button>
              </div>
            </form>
          ) : (
            <>
              {value && (
                <button
                  type="button"
                  onMouseDown={event => event.preventDefault()}
                  onClick={() => selectAddress('')}
                  className="w-full border-b border-gray-100 px-3 py-2 text-left text-xs text-gray-500 hover:bg-gray-50 dark:border-[#262626] dark:text-[#a1a1aa] dark:hover:bg-[#262626]"
                >
                  Clear active address
                </button>
              )}
              <ul id={listboxId} role="listbox" className="max-h-64 overflow-y-auto py-1">
                {loading ? (
                  <li role="option" aria-selected={false} aria-disabled="true" className="space-y-2 px-3 py-3">
                    <div className="h-4 animate-pulse rounded bg-gray-100 dark:bg-[#262626]" />
                    <div className="h-4 w-3/4 animate-pulse rounded bg-gray-100 dark:bg-[#262626]" />
                    <div className="h-4 w-5/6 animate-pulse rounded bg-gray-100 dark:bg-[#262626]" />
                  </li>
                ) : error && options.length === 0 ? (
                  <li role="option" aria-selected={false} aria-disabled="true" className="px-3 py-3 text-xs text-red-600">{error}</li>
                ) : filteredOptions.length === 0 ? (
                  <li role="option" aria-selected={false} aria-disabled="true" className="px-3 py-3 text-xs text-gray-500">
                    {options.length === 0 ? 'No saved addresses found for this vendor.' : 'No addresses match your search.'}
                  </li>
                ) : (
                  filteredOptions.map((address, index) => {
                    const selected = String(address.id) === value
                    const active = index === activeIndex
                    return (
                      <li
                        key={address.id}
                        id={`${listboxId}-option-${address.id}`}
                        role="option"
                        aria-selected={selected}
                        onMouseEnter={() => setActiveIndex(index)}
                        onMouseDown={event => event.preventDefault()}
                        onClick={() => selectAddress(String(address.id))}
                        className={`cursor-pointer px-3 py-2.5 text-sm ${active ? 'bg-gray-50 dark:bg-[#262626]' : ''} ${selected ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-[#a1a1aa]'}`}
                      >
                        <span className="block truncate font-medium">{address.label || address.address_type.replace(/_/g, ' ') || `Address #${address.id}`}</span>
                        <span className="block truncate text-xs text-gray-500 dark:text-[#a1a1aa]">
                          {[address.formatted_address, address.locality, address.is_default ? 'Default' : '', address.is_verified ? 'Verified' : ''].filter(Boolean).join(' · ')}
                        </span>
                      </li>
                    )
                  })
                )}
              </ul>
              <button
                type="button"
                onMouseDown={event => event.preventDefault()}
                onClick={() => {
                  setAddressDraft({ ...EMPTY_VENDOR_ADDRESS_DRAFT })
                  setCreateAddressError(null)
                  setAddingAddress(true)
                }}
                disabled={loading || creatingAddress}
                className="flex w-full items-center gap-2 border-t border-gray-100 px-3 py-2.5 text-left text-sm font-medium text-[#c88a20] hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#262626] dark:text-[#eba236] dark:hover:bg-[#262626]"
              >
                <Plus className="h-4 w-4" />
                Add new address
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function buildHours(src: unknown): Record<string, { open: string; close: string; closed: boolean; periods?: { open: string; close: string }[] }> {
  const out: Record<string, { open: string; close: string; closed: boolean; periods?: { open: string; close: string }[] }> = {}
  const s = src && typeof src === 'object' && !Array.isArray(src) ? (src as Record<string, unknown>) : {}
  for (const day of DAYS) {
    const key = day.toLowerCase()
    const cur = s[key] ?? s[day]
    if (Array.isArray(cur)) {
      const periods = cur.flatMap((candidate) => {
        if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return []
        const period = candidate as Record<string, unknown>
        return typeof period.open === 'string' && typeof period.close === 'string'
          ? [{ open: period.open, close: period.close }]
          : []
      })
      const firstPeriod = periods[0] || { open: '09:00', close: '21:00' }
      out[day] = {
        ...firstPeriod,
        closed: periods.length === 0,
        periods: periods.length > 0 ? periods : [firstPeriod],
      }
      continue
    }

    if (cur && typeof cur === 'object') {
      const legacy = cur as Record<string, unknown>
      const period = {
        open: typeof legacy.open === 'string' ? legacy.open : '09:00',
        close: typeof legacy.close === 'string' ? legacy.close : '21:00',
      }
      out[day] = { ...period, closed: legacy.closed === true, periods: [period] }
      continue
    }

    out[day] = { open: '09:00', close: '21:00', closed: false }
  }
  return out
}
function isoToDateTimeLocal(iso: string | null | undefined, timezone: string): string {
  if (!iso) return ''
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(iso))
    const values = Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, part.value]))
    return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`
  } catch {
    return ''
  }
}

function dateTimeLocalToIso(value: string, timezone: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) return null
  const [, yearText, monthText, dayText, hourText, minuteText] = match
  const [year, month, day, hour, minute] = [yearText, monthText, dayText, hourText, minuteText].map(Number)
  const wallTime = Date.UTC(year, month - 1, day, hour, minute)
  if (new Date(wallTime).toISOString().slice(0, 16) !== value) return null

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  let timestamp = wallTime
  for (let attempt = 0; attempt < 4; attempt++) {
    const formatted = Object.fromEntries(
      formatter.formatToParts(new Date(timestamp))
        .filter(part => part.type !== 'literal')
        .map(part => [part.type, Number(part.value)]),
    )
    const representedWallTime = Date.UTC(
      formatted.year,
      formatted.month - 1,
      formatted.day,
      formatted.hour,
      formatted.minute,
    )
    timestamp += wallTime - representedWallTime
  }

  const finalParts = Object.fromEntries(
    formatter.formatToParts(new Date(timestamp))
      .filter(part => part.type !== 'literal')
      .map(part => [part.type, part.value]),
  )
  if (`${finalParts.year}-${finalParts.month}-${finalParts.day}T${finalParts.hour}:${finalParts.minute}` !== value) {
    return null
  }
  return new Date(timestamp).toISOString()
}

export function MerchantForm({ initial, onSuccess, onCancel, fixedVendorId }: { initial?: MerchantDoc | null; onSuccess: () => void; onCancel: () => void; fixedVendorId?: number }) {
  const isEdit = !!initial
  const initialVendorId = relationId(initial?.vendor)
  const initialActiveAddressId = relationId(initial?.activeAddress)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [vendors, setVendors] = useState<{ id: number; businessName: string }[]>([])
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoriesError, setCategoriesError] = useState<string | null>(null)
  const [showCategoryForm, setShowCategoryForm] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryIconId, setNewCategoryIconId] = useState<string | number | undefined>()
  const [creatingCategory, setCreatingCategory] = useState(false)
  const [categoryCreateError, setCategoryCreateError] = useState<string | null>(null)
  const [vendorAddresses, setVendorAddresses] = useState<VendorAddressOption[]>([])
  const [addressesLoading, setAddressesLoading] = useState(false)
  const [addressesError, setAddressesError] = useState<string | null>(null)
  const [activeAddressDirty, setActiveAddressDirty] = useState(false)
  const [thumbnailId, setThumbnailId] = useState<string | number | undefined>((initial?.media as any)?.thumbnail?.id || (initial as any)?.thumbnail)
  const [storeFrontImageId, setStoreFrontImageId] = useState<string | number | undefined>((initial?.media as any)?.storeFrontImage?.id || (initial as any)?.storeFrontImage)

  const initialHours = buildHours(initial?.operatingHours)
  const [form, setForm] = useState({
    vendor: fixedVendorId ? String(fixedVendorId) : initialVendorId,
    outletName: initial?.outletName || '',
    contactPhone: initial?.contactInfo?.phone || '',
    contactEmail: initial?.contactInfo?.email || '',
    managerName: initial?.contactInfo?.managerName || '',
    managerPhone: initial?.contactInfo?.managerPhone || '',
    isActive: initial?.isActive ?? true,
    isAcceptingOrders: initial?.isAcceptingOrders ?? true,
    vacationMode: isVacationModeActive(initial?.vacationMode, initial?.vacationModeEndsAt),
    vacationModeResume: initial?.vacationModeEndsAt ? 'scheduled' : 'indefinite',
    vacationModeEndsAt: isoToDateTimeLocal(initial?.vacationModeEndsAt, TIMEZONE),
    isCurrentlyDelivering: (initial as any)?.is_currently_delivering ?? true,
    merchantCategoryIds: Array.isArray(initial?.merchant_categories) ? initial.merchant_categories.map((c:any)=> typeof c==='object' ? String(c.id) : String(c)) : [],
    activeAddress: initialActiveAddressId,
    hours: initialHours,
  })
  const currentVendorIdRef = useRef(form.vendor)
  currentVendorIdRef.current = form.vendor
  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }))
  const setDay = (day: string, key: string, v: string | boolean) =>
    setForm(prev => {
      const current = prev.hours[day] || { open: '09:00', close: '21:00', closed: false }
      const periods = current.periods || [{ open: current.open, close: current.close }]
      const next = { ...current, [key]: v, periods: key === 'closed' ? periods : periods.map((period, index) => index === 0 ? { ...period, [key]: v } : period) }
      return { ...prev, hours: { ...prev.hours, [day]: next } }
    })
  const addPeriod = (day: string) => setForm(prev => {
    const current = prev.hours[day] || { open: '09:00', close: '21:00', closed: false }
    return { ...prev, hours: { ...prev.hours, [day]: { ...current, closed: false, periods: [...(current.periods || [{ open: current.open, close: current.close }]), { open: '17:00', close: '21:00' }] } } }
  })
  const removePeriod = (day: string, index: number) => setForm(prev => {
    const current = prev.hours[day]
    if (!current?.periods || current.periods.length <= 1) return prev
    const periods = current.periods.filter((_, periodIndex) => periodIndex !== index)
    return { ...prev, hours: { ...prev.hours, [day]: { ...current, open: periods[0].open, close: periods[0].close, periods } } }
  })

  useEffect(() => {
    fetch('/api/vendors?limit=100', { cache: 'no-store' })
      .then(r => r.json())
      .then(j => {
        const docs = j.docs || j.data || []
        setVendors(docs.map((d: any) => ({ id: d.id, businessName: d.businessName || `Vendor #${d.id}` })))
      })
      .catch(() => {})
    const loadCategories = async () => {
      try {
        const response = await fetch('/api/merchant-categories?limit=100', { cache: 'no-store' })
        const result = await response.json().catch(() => null)
        if (!response.ok) throw new Error(result?.error || 'Failed to load merchant categories.')
        const docs = result?.docs || result?.data || result?.categories || result?.items || []
        const items = Array.isArray(docs) ? docs : Array.isArray(result) ? result : []
        const loadedCategories = items.flatMap((item: unknown) => {
          if (!item || typeof item !== 'object') return []
          const category = item as Record<string, unknown>
          const id = Number(category.id)
          if (!Number.isSafeInteger(id) || id <= 0) return []
          return [{ id, name: typeof category.name === 'string' ? category.name : `Category #${id}` }]
        })
        setCategories(current => {
          const loadedIds = new Set(loadedCategories.map(category => category.id))
          return [...loadedCategories, ...current.filter(category => !loadedIds.has(category.id))]
        })
      } catch (loadError) {
        setCategoriesError(loadError instanceof Error ? loadError.message : 'Failed to load merchant categories.')
      } finally {
        setCategoriesLoading(false)
      }
    }
    void loadCategories()
  }, [])

  useEffect(() => {
    if (!form.vendor) {
      setVendorAddresses([])
      setAddressesError(null)
      setAddressesLoading(false)
      return
    }

    const controller = new AbortController()
    const loadAddresses = async () => {
      setAddressesLoading(true)
      setAddressesError(null)
      try {
        const response = await fetch(`/api/vendors/${encodeURIComponent(form.vendor)}/addresses`, {
          cache: 'no-store',
          signal: controller.signal,
        })
        const result = await response.json().catch(() => null)
        if (!response.ok) throw new Error(result?.error || 'Failed to load vendor addresses')
        if (!result || !Array.isArray(result.addresses)) throw new Error('Invalid vendor addresses response')

        const addresses = result.addresses
          .map(parseVendorAddressOption)
          .filter((address: VendorAddressOption | null): address is VendorAddressOption => address !== null)
        setVendorAddresses(addresses)
      } catch (loadError) {
        if (controller.signal.aborted) return
        setVendorAddresses([])
        setAddressesError(loadError instanceof Error ? loadError.message : 'Failed to load vendor addresses')
      } finally {
        if (!controller.signal.aborted) setAddressesLoading(false)
      }
    }

    void loadAddresses()
    return () => controller.abort()
  }, [form.vendor])

  const createVendorAddress = async (vendorId: string, addressDraft: VendorAddressDraft) => {
    if (!vendorId) throw new Error('Select a vendor before adding an address.')
    const response = await fetch(`/api/vendors/${encodeURIComponent(vendorId)}/addresses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(addressDraft),
    })
    const result = await response.json().catch(() => null)
    if (!response.ok) throw new Error(result?.error || 'Failed to create address.')
    const address = parseVendorAddressOption(result?.address)
    if (!address) throw new Error('The saved address response was invalid.')

    if (currentVendorIdRef.current === vendorId) {
      setVendorAddresses(current => [address, ...current.filter(existing => existing.id !== address.id)])
      setAddressesError(null)
    }
    return address
  }

  useEffect(() => {
    if (!initial) return
    setForm({
      vendor: relationId(initial.vendor),
      outletName: initial.outletName || '',
      contactPhone: initial.contactInfo?.phone || '',
      contactEmail: initial.contactInfo?.email || '',
      managerName: initial.contactInfo?.managerName || '',
      managerPhone: initial.contactInfo?.managerPhone || '',
      isActive: initial.isActive ?? true,
      isAcceptingOrders: initial.isAcceptingOrders ?? true,
      vacationMode: isVacationModeActive(initial.vacationMode, initial.vacationModeEndsAt),
      vacationModeResume: initial.vacationModeEndsAt ? 'scheduled' : 'indefinite',
      vacationModeEndsAt: isoToDateTimeLocal(initial.vacationModeEndsAt, TIMEZONE),
      isCurrentlyDelivering: (initial as any)?.is_currently_delivering ?? true,
      merchantCategoryIds: Array.isArray(initial.merchant_categories) ? initial.merchant_categories.map((c:any)=> typeof c==='object' ? String(c.id) : String(c)) : [],
      activeAddress: relationId(initial.activeAddress),
      hours: buildHours(initial.operatingHours),
    })
    setActiveAddressDirty(false)
    setThumbnailId((initial?.media as any)?.thumbnail?.id || (initial as any)?.thumbnail)
    setStoreFrontImageId((initial?.media as any)?.storeFrontImage?.id || (initial as any)?.storeFrontImage)
    setError(null)
  }, [initial])

  useEffect(() => {
    if (!form.vacationMode || !form.vacationModeEndsAt) return
    const checkResumeTime = () => {
      try {
        const endsAt = dateTimeLocalToIso(form.vacationModeEndsAt, TIMEZONE)
        if (!endsAt || Date.parse(endsAt) > Date.now()) return
        setForm(current => ({
          ...current,
          vacationMode: false,
          vacationModeResume: 'indefinite',
          vacationModeEndsAt: '',
        }))
      } catch {
        return
      }
    }
    checkResumeTime()
    const interval = window.setInterval(checkResumeTime, 30_000)
    return () => window.clearInterval(interval)
  }, [form.vacationMode, form.vacationModeEndsAt])

  const toggleCategory = (id: string) => {
    setForm(p => {
      const exists = p.merchantCategoryIds.includes(id)
      return { ...p, merchantCategoryIds: exists ? p.merchantCategoryIds.filter(x=>x!==id) : [...p.merchantCategoryIds, id] }
    })
  }

  const createCategory = async () => {
    const name = newCategoryName.trim()
    if (name.length < 2) {
      setCategoryCreateError('Category name must be at least 2 characters.')
      return
    }
    const rawIconId = newCategoryIconId == null ? '' : String(newCategoryIconId).trim()
    const iconId = rawIconId ? Number(rawIconId) : null
    if (iconId !== null && (!Number.isSafeInteger(iconId) || iconId <= 0)) {
      setCategoryCreateError('Select a valid category image.')
      return
    }

    setCreatingCategory(true)
    setCategoryCreateError(null)
    try {
      const response = await fetch('/api/merchant-categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, ...(iconId !== null ? { icon: iconId } : {}) }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error || 'Failed to create merchant category.')

      const created = result?.doc
      const id = Number(created?.id)
      if (!Number.isSafeInteger(id) || id <= 0) throw new Error('The saved category response was invalid.')
      const createdName = typeof created?.name === 'string' ? created.name : name
      const categoryId = String(id)

      setCategories(current => current.some(category => category.id === id)
        ? current
        : [...current, { id, name: createdName }])
      setForm(current => ({
        ...current,
        merchantCategoryIds: current.merchantCategoryIds.includes(categoryId)
          ? current.merchantCategoryIds
          : [...current.merchantCategoryIds, categoryId],
      }))
      setShowCategoryForm(false)
      setNewCategoryName('')
      setNewCategoryIconId(undefined)
    } catch (createError) {
      setCategoryCreateError(createError instanceof Error ? createError.message : 'Failed to create merchant category.')
    } finally {
      setCreatingCategory(false)
    }
  }

  const submit = async () => {
    setError(null)
    if (!form.vendor) return setError('Vendor is required')
    if (!form.outletName.trim() || form.outletName.trim().length < 2) return setError('Outlet name is required (min 2 chars)')
    if (form.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())) return setError('Contact email must be valid')
    let vacationModeEndsAt: string | null = null
    if (form.vacationMode && form.vacationModeResume === 'scheduled') {
      vacationModeEndsAt = dateTimeLocalToIso(form.vacationModeEndsAt, TIMEZONE)
      if (!vacationModeEndsAt) return setError('Choose a valid resume time in Asia/Manila.')
      if (Date.parse(vacationModeEndsAt) <= Date.now()) return setError('Vacation mode resume time must be in the future.')
    }
    const operatingHours: Record<string, { open: string; close: string }[]> = {}
    for (const d of DAYS) {
      const h = form.hours[d]
      operatingHours[d.toLowerCase()] = h.closed ? [] : (h.periods || [{ open: h.open || '09:00', close: h.close || '21:00' }]).map((period, index) => index === 0 ? { open: h.open || period.open, close: h.close || period.close } : period)
    }

    setSaving(true)
    try {
      // The admin BFF applies only fields included in this payload, preserving fields managed elsewhere.
      const payload: any = {
        vendor: Number(form.vendor),
        outletName: form.outletName.trim(),
        contactInfo: {
          phone: form.contactPhone.trim() || null,
          email: form.contactEmail.trim() || null,
          managerName: form.managerName.trim() || null,
          managerPhone: form.managerPhone.trim() || null,
        },
        isActive: form.isActive,
        isAcceptingOrders: form.isAcceptingOrders,
        vacationMode: form.vacationMode,
        vacationModeEndsAt,
        is_currently_delivering: form.isCurrentlyDelivering,
        timezone: TIMEZONE,
        merchant_categories: form.merchantCategoryIds.map(v=> Number(v)).filter(n=> !Number.isNaN(n)),
        activeAddress: form.activeAddress.trim() ? Number(form.activeAddress.trim()) : null,
        operatingHours,
      }
      if (isEdit && !activeAddressDirty) delete payload.activeAddress
      // Include only editable media fields so other media values remain unchanged.
      const media: any = {}
      if (thumbnailId != null && String(thumbnailId).trim() !== '') media.thumbnail = Number(thumbnailId)
      else if (isEdit && thumbnailId === '' ) media.thumbnail = null
      if (storeFrontImageId != null && String(storeFrontImageId).trim() !== '') media.storeFrontImage = Number(storeFrontImageId)
      else if (isEdit && storeFrontImageId === '' ) media.storeFrontImage = null
      if (Object.keys(media).length > 0) payload.media = media

      const url = isEdit ? `/api/merchants/${(initial as any).id}` : '/api/merchants'
      const method = isEdit ? 'PATCH' : 'POST'
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const j = await res.json().catch(()=>({}))
      if (!res.ok) throw new Error(j.error || j.details || 'Request failed')
      onSuccess()
    } catch (e:any) { setError(e.message || 'Save failed') }
    finally { setSaving(false) }
  }

  const inputCls = 'mt-1 w-full px-3 py-2.5 rounded-lg border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#0a0a0a] text-sm'
  const labelCls = 'text-xs font-medium text-gray-700 dark:text-[#a1a1aa]'
  const initialAddressDetails = initial?.activeAddress && typeof initial.activeAddress === 'object'
    ? initial.activeAddress as Record<string, unknown>
    : null
  const activeAddressFallbackLabel = form.activeAddress
    ? typeof initialAddressDetails?.formatted_address === 'string' && initialAddressDetails.formatted_address
      ? initialAddressDetails.formatted_address
      : `Current address #${form.activeAddress}`
    : ''

  return (
    <div className="bg-white dark:bg-[#171717] rounded-xl border border-gray-200 dark:border-[#262626] shadow-sm overflow-hidden">
      <div className="p-6 space-y-7">
        {error && <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300"><AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {error}</div>}

        <div>
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2"><Building className="w-4 h-4 text-[#eba236]" /> Vendor & Identity</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className={labelCls}>Vendor *</label>
              <select value={form.vendor} onChange={e=>{
                const vendor = e.target.value
                setForm(current => ({ ...current, vendor, activeAddress: '' }))
                setActiveAddressDirty(true)
              }} disabled={!!fixedVendorId} className={`${inputCls} ${fixedVendorId ? 'cursor-not-allowed opacity-70' : ''}`}>
                <option value="">Select vendor</option>
                {vendors.map(v=> <option key={v.id} value={String(v.id)}>{v.businessName} (#{v.id})</option>)}
              </select>
              <p className="text-xs text-gray-400 mt-1">Parent business entity — required</p>
            </div>
            <div><label className={labelCls}>Outlet name *</label><input value={form.outletName} onChange={e=>set('outletName', e.target.value)} placeholder="Jollibee Manila" className={inputCls} /></div>
            <div className="flex items-center gap-3 pt-6 flex-wrap">
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={e=>set('isActive', e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-[#eba236]" /> <span className="text-sm font-medium text-gray-700 dark:text-white">Active</span></label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.isAcceptingOrders} onChange={e=>set('isAcceptingOrders', e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-[#eba236]" /> <span className="text-sm font-medium text-gray-700 dark:text-white">Accepting orders</span></label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.isCurrentlyDelivering} onChange={e=>set('isCurrentlyDelivering', e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-[#eba236]" /> <span className="text-sm font-medium text-gray-700 dark:text-white">Currently delivering</span></label>
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2"><Phone className="w-4 h-4 text-blue-600" /> Contact</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={labelCls}>Outlet phone</label><input value={form.contactPhone} onChange={e=>set('contactPhone', e.target.value)} placeholder="+63 912 345 6789" className={inputCls} /></div>
            <div><label className={labelCls}>Outlet email</label><input value={form.contactEmail} onChange={e=>set('contactEmail', e.target.value)} placeholder="outlet@business.com" type="email" className={inputCls} /></div>
            <div><label className={labelCls}>Manager name</label><input value={form.managerName} onChange={e=>set('managerName', e.target.value)} placeholder="Juan Dela Cruz" className={inputCls} /></div>
            <div><label className={labelCls}>Manager phone</label><input value={form.managerPhone} onChange={e=>set('managerPhone', e.target.value)} placeholder="+63 912..." className={inputCls} /></div>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2"><Clock className="w-4 h-4 text-amber-600" /> Operational</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {isEdit && <div className="sm:col-span-2 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-900/10 p-4 space-y-3">
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.vacationMode} onChange={e=>set('vacationMode', e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-[#eba236]" />
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">Vacation mode</span>
                </label>
                <p className="text-xs text-gray-600 dark:text-[#a1a1aa] mt-1 ml-6">Temporarily stop new orders. The outlet’s active status, order settings, and regular hours stay unchanged.</p>
              </div>
              {form.vacationMode && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Resume</label>
                  <select value={form.vacationModeResume} onChange={e=>set('vacationModeResume', e.target.value)} className={inputCls}>
                    <option value="scheduled">At a specific date and time</option>
                    <option value="indefinite">Only when turned off manually</option>
                  </select>
                </div>
                {form.vacationModeResume === 'scheduled' && <div>
                  <label className={labelCls}>Resume date and time ({TIMEZONE})</label>
                  <input type="datetime-local" value={form.vacationModeEndsAt} onChange={e=>set('vacationModeEndsAt', e.target.value)} className={inputCls} />
                  <p className="text-xs text-gray-500 dark:text-[#a1a1aa] mt-1">New orders automatically become available at this time in Asia/Manila.</p>
                </div>}
              </div>}
            </div>}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2"><Tag className="w-4 h-4 text-purple-600" /> Categories & Address</h4>
          <div className="space-y-4">
            <div>
              <label className={labelCls}>Merchant categories</label>
              {categoriesLoading && categories.length === 0 && <p className="mt-1 text-xs text-gray-400">Loading categories...</p>}
              {!categoriesLoading && categories.length === 0 && !categoriesError && <p className="mt-1 text-xs text-gray-400">No categories yet. Add one below.</p>}
              {categoriesError && <p role="status" className="mt-1 text-xs text-red-600">Could not load existing categories: {categoriesError}</p>}
              {categories.length > 0 && (
                <div className="mt-1 grid max-h-40 grid-cols-1 gap-1.5 overflow-auto rounded-lg border border-gray-200 bg-gray-50 p-2 dark:border-[#262626] dark:bg-[#0a0a0a] sm:grid-cols-2">
                  {categories.map(c=> (
                    <label key={c.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-white dark:hover:bg-[#171717] px-1.5 py-1 rounded">
                      <input type="checkbox" checked={form.merchantCategoryIds.includes(String(c.id))} onChange={()=> toggleCategory(String(c.id))} className="h-4 w-4 rounded border-gray-300 text-[#eba236]" />
                      <span className="text-gray-700 dark:text-white truncate">{c.name} <span className="text-xs text-gray-400">#{c.id}</span></span>
                    </label>
                  ))}
                </div>
              )}
              {showCategoryForm ? (
                <form
                  onSubmit={event => {
                    event.preventDefault()
                    void createCategory()
                  }}
                  className="mt-2 space-y-2 rounded-lg border border-gray-200 bg-white p-3 dark:border-[#262626] dark:bg-[#0a0a0a]"
                >
                  {categoryCreateError && <p role="alert" className="text-xs text-red-600">{categoryCreateError}</p>}
                  <div>
                    <label htmlFor="new-merchant-category-name" className={labelCls}>New category name</label>
                    <input
                      id="new-merchant-category-name"
                      autoComplete="off"
                      minLength={2}
                      required
                      value={newCategoryName}
                      onChange={event => setNewCategoryName(event.target.value)}
                      placeholder="e.g. Bakery"
                      className={`${inputCls} mt-1`}
                    />
                    <p className="mt-1 text-[11px] text-gray-400">A unique slug will be generated from the name.</p>
                  </div>
                  <div>
                    <label className={labelCls}>Category image</label>
                    <MediaUploader
                      value={newCategoryIconId}
                      onChange={setNewCategoryIconId}
                      accept="image/*"
                      className="mt-1"
                      showMediaLibraryButton={false}
                    />
                    <p className="mt-1 text-[11px] text-gray-400">This image is saved as the category icon.</p>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCategoryForm(false)
                        setNewCategoryIconId(undefined)
                        setCategoryCreateError(null)
                      }}
                      disabled={creatingCategory}
                      className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 dark:border-[#262626] dark:text-[#a1a1aa] dark:hover:bg-[#262626]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={creatingCategory}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#eba236] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c88a20] disabled:opacity-50"
                    >
                      {creatingCategory ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                      {creatingCategory ? 'Adding...' : 'Add category'}
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setNewCategoryName('')
                    setNewCategoryIconId(undefined)
                    setCategoryCreateError(null)
                    setShowCategoryForm(true)
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-gray-300 px-3 py-2 text-xs font-medium text-gray-600 hover:border-[#eba236] hover:bg-amber-50 hover:text-[#c88a20] dark:border-[#404040] dark:text-[#a1a1aa] dark:hover:border-[#eba236] dark:hover:bg-[#262626] dark:hover:text-[#eba236]"
                >
                  <Plus className="h-4 w-4" />
                  Add category
                </button>
              )}
              {form.merchantCategoryIds.length>0 && <p className="text-xs text-gray-500 mt-1">Selected: {form.merchantCategoryIds.join(', ')}</p>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label id="merchant-active-address-label" className={labelCls}>Branch Address</label>
                <ActiveAddressCombobox
                  value={form.activeAddress}
                  options={vendorAddresses}
                  loading={addressesLoading}
                  error={addressesError}
                  disabled={!form.vendor}
                  fallbackLabel={activeAddressFallbackLabel}
                  resetKey={form.vendor}
                  onCreateAddress={createVendorAddress}
                  onChange={value=>{
                    set('activeAddress', value)
                    setActiveAddressDirty(true)
                  }}
                />
                {addressesError
                  ? <p className="mt-1 text-xs text-red-600">{addressesError}</p>
                  : !form.vendor
                    ? <p className="mt-1 text-xs text-gray-400">Select a vendor to load its saved addresses.</p>
                    : addressesLoading
                      ? <p className="mt-1 text-xs text-gray-400">Loading addresses for this vendor's owner account...</p>
                      : form.activeAddress && !vendorAddresses.some(address => String(address.id) === form.activeAddress)
                        ? <p className="mt-1 text-xs text-amber-600 dark:text-amber-500">The current address is not among this vendor owner's saved addresses. Select another address or clear it.</p>
                      : vendorAddresses.length === 0
                        ? <p className="mt-1 text-xs text-gray-400">No saved addresses found for this vendor's owner account.</p>
                        : <p className="mt-1 text-xs text-gray-400">Only addresses owned by this vendor's owner account are listed.</p>}
              </div>
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2"><ImageIcon className="w-4 h-4 text-[#eba236]" /> Media</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Thumbnail</label>
              <MediaUploader value={thumbnailId} onChange={id=>setThumbnailId(id)} accept="image/*" className="mt-1" />
            </div>
            <div>
              <label className={labelCls}>Store front image</label>
              <MediaUploader value={storeFrontImageId} onChange={id=>setStoreFrontImageId(id)} accept="image/*" className="mt-1" />
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2"><Clock className="w-4 h-4 text-[#eba236]" /> Weekly operating hours</h4>
          <div className="rounded-xl border border-gray-200 dark:border-[#262626] divide-y divide-gray-100 dark:divide-[#262626] overflow-hidden">
            {DAYS.map((day) => {
              const h = form.hours[day] || { open: '09:00', close: '21:00', closed: false }
              return (
                <div key={day} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 px-4 py-2.5">
                  <span className="text-sm font-medium text-gray-900 dark:text-white w-24 shrink-0">{day}</span>
                  <label className="flex items-center gap-2 text-sm text-gray-500 dark:text-[#a1a1aa] cursor-pointer shrink-0">
                    <input type="checkbox" checked={!!h.closed} onChange={(e) => setDay(day, 'closed', e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-[#eba236]" /> Closed
                  </label>
                  <div className={`flex flex-col gap-2 ${h.closed ? 'opacity-40 pointer-events-none' : ''}`}>
                    {(h.periods || [{ open: h.open || '09:00', close: h.close || '21:00' }]).map((period, periodIndex) => (
                      <div key={`${day}-${periodIndex}`} className="flex items-center gap-2">
                        <input type="time" value={periodIndex === 0 ? h.open : period.open} onChange={(e) => periodIndex === 0 ? setDay(day, 'open', e.target.value) : setForm(prev => ({ ...prev, hours: { ...prev.hours, [day]: { ...h, periods: (h.periods || [period]).map((p, i) => i === periodIndex ? { ...p, open: e.target.value } : p) } } }))} disabled={h.closed} className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#0a0a0a] text-sm" />
                        <span className="text-gray-400">to</span>
                        <input type="time" value={periodIndex === 0 ? h.close : period.close} onChange={(e) => periodIndex === 0 ? setDay(day, 'close', e.target.value) : setForm(prev => ({ ...prev, hours: { ...prev.hours, [day]: { ...h, periods: (h.periods || [period]).map((p, i) => i === periodIndex ? { ...p, close: e.target.value } : p) } } }))} disabled={h.closed} className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#0a0a0a] text-sm" />
                        {periodIndex > 0 && <button type="button" onClick={() => removePeriod(day, periodIndex)} disabled={h.closed} className="text-xs text-red-600 hover:underline">Remove</button>}
                      </div>
                    ))}
                    <button type="button" onClick={() => addPeriod(day)} disabled={h.closed} className="self-start text-xs font-medium text-[#b97810] hover:underline">Add period</button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

      </div>
      <div className="flex items-center justify-end gap-2 border-t border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#0a0a0a] px-6 py-4 rounded-b-xl">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-gray-300 dark:border-[#262626] bg-white dark:bg-[#171717] px-4 py-2 text-sm font-medium text-gray-700 dark:text-[#a1a1aa] hover:bg-gray-50 dark:hover:bg-[#262626] disabled:opacity-50">Cancel</button>
        <button type="button" onClick={submit} disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-[#eba236] hover:bg-[#c88a20] px-6 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {saving && <RefreshCw className="h-4 w-4 animate-spin" />} {isEdit ? 'Save changes' : 'Create outlet'}
        </button>
      </div>
    </div>
  )
}
