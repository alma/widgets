import { createKey, readCache, setCache } from '@/domain/api/eligibility-cache'
import type { EligibilityInput } from '@/domain/api/eligibility.types'
import { mockButtonPlans } from '@/test/fixtures/plans'

// A fixed BUILD_VERSION, so the hash below stays known. A test may switch it.
const buildVersion = vi.hoisted(() => {
  const contractTest = 'contract-test'
  return { contractTest, current: contractTest }
})
vi.mock('@/config/build-version.const', () => ({
  get BUILD_VERSION() {
    return buildVersion.current
  },
}))

const HOUR = 3600000
const SANDBOX = 'https://api.sandbox.getalma.eu'

describe('createKey', () => {
  const input = (overrides: Partial<EligibilityInput> = {}): EligibilityInput => ({
    domain: SANDBOX,
    merchantId: 'm',
    purchaseAmount: 45000,
    ...overrides,
  })

  it('gives the known hash for an amount and no other option', () => {
    expect(createKey(input())).toBe('A969556424')
  })

  it('changes with each option', () => {
    const keys = [
      createKey(input()),
      createKey(input({ purchaseAmount: 45001 })),
      createKey(input({ merchantId: 'n' })),
      createKey(input({ domain: 'https://api.getalma.eu' })),
      createKey(input({ configPlans: [] })),
      createKey(input({ configPlans: null })),
      createKey(input({ customerBillingCountry: 'FR' })),
      createKey(input({ customerShippingCountry: 'FR' })),
      createKey(input({ merchantCoversAllFees: false })),
    ]
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('misses an entry written by another build version', ({ onTestFinished }) => {
    onTestFinished(() => {
      buildVersion.current = buildVersion.contractTest
    })
    buildVersion.current = '3.1.0'
    setCache(createKey(input()), mockButtonPlans)
    expect(readCache(createKey(input()))).not.toBeNull()

    buildVersion.current = '3.1.1'

    expect(readCache(createKey(input()))).toBeNull()
  })

  it('keeps the key order of the plans as given', () => {
    const minFirst = [{ minAmount: 100, installmentsCount: 3, maxAmount: 200000 }]
    const countFirst = [{ installmentsCount: 3, minAmount: 100, maxAmount: 200000 }]
    expect(createKey(input({ configPlans: minFirst }))).not.toBe(
      createKey(input({ configPlans: countFirst })),
    )
  })
})

describe('setCache', () => {
  it('stores the value and the write time', () => {
    setCache('key', [])
    expect(sessionStorage.getItem('key')).toBe('{"value":[],"timestamp":1638350762000}')
  })

  it('reads back what it wrote, whatever the other keys', () => {
    setCache('someKey', mockButtonPlans)
    setCache('otherKey', [mockButtonPlans[0]])

    expect(readCache('someKey')).toEqual(mockButtonPlans)
    expect(readCache('otherKey')).toEqual([mockButtonPlans[0]])
  })

  it('lets a storage error through', () => {
    const error = new DOMException('The quota has been exceeded.', 'QuotaExceededError')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw error
    })
    expect(() => setCache('key', [])).toThrow(error)
  })
})

describe('readCache', () => {
  const seed = (entry: unknown) => sessionStorage.setItem('key', JSON.stringify(entry))

  it('returns the plans of a fresh entry', () => {
    setCache('key', mockButtonPlans)
    expect(readCache('key')).toEqual(mockButtonPlans)
  })

  it('returns null for a missing entry', () => {
    expect(readCache('key')).toBeNull()
  })

  it('keeps an entry without timestamp, which never expires', () => {
    seed({ value: mockButtonPlans })
    expect(readCache('key')).toEqual(mockButtonPlans)
  })

  it.each([
    { age: HOUR + 1, expired: true },
    { age: HOUR, expired: true },
    { age: HOUR - 1, expired: false },
  ])('treats an entry written $age ms ago as expired: $expired', ({ age, expired }) => {
    seed({ value: mockButtonPlans, timestamp: Date.now() - age })

    expect(readCache('key')).toEqual(expired ? null : mockButtonPlans)
    expect(sessionStorage.getItem('key') === null).toBe(expired)
  })

  it('deletes only the expired entry', () => {
    sessionStorage.setItem('merchant-cart', 'keep me')
    seed({ value: mockButtonPlans, timestamp: Date.now() - HOUR })
    readCache('key')
    expect(sessionStorage.getItem('merchant-cart')).toBe('keep me')
  })

  it.each([
    ['an expired entry with no value', { timestamp: Date.now() - HOUR }],
    ['an entry with an empty value', null],
  ])('returns null for %s', (_, entry) => {
    seed(entry)
    expect(readCache('key')).toBeNull()
  })

  it.each([
    ['a value that is not an array', JSON.stringify({ value: { installments_count: 3 } })],
    ['a value that is a string', JSON.stringify({ value: 'plans', timestamp: Date.now() })],
    ['text that is not JSON', '{not json'],
  ])('deletes a corrupt entry and returns null for %s', (_, raw) => {
    sessionStorage.setItem('key', raw)
    sessionStorage.setItem('merchant-cart', 'keep me')

    expect(readCache('key')).toBeNull()
    expect(sessionStorage.getItem('key')).toBeNull()
    expect(sessionStorage.getItem('merchant-cart')).toBe('keep me')
  })

  it('lets a storage error through when it reads', () => {
    const error = new DOMException('The operation is insecure.', 'SecurityError')
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw error
    })
    expect(() => readCache('key')).toThrow(error)
  })

  it('lets a storage error through when it deletes', () => {
    const error = new DOMException('The operation is insecure.', 'SecurityError')
    seed({ value: mockButtonPlans, timestamp: Date.now() - HOUR })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw error
    })
    expect(() => readCache('key')).toThrow(error)
  })

  it('lets the error of a sessionStorage getter through', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'sessionStorage')
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      get() {
        throw new DOMException('The operation is insecure.', 'SecurityError')
      },
    })
    try {
      expect(() => readCache('key')).toThrow(DOMException)
    } finally {
      Object.defineProperty(window, 'sessionStorage', descriptor as PropertyDescriptor)
    }
  })
})
