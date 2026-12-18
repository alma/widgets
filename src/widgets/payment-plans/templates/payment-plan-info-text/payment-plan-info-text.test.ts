import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import type { EligibilityPlanToDisplay, EligiblePlan } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import { eligiblePlanBuilder, ineligiblePlanBuilder } from '@/test/fixtures/plan-builders'
import {
  mockP4XAboveMaxDisplayPlan,
  mockP10XBelowMinDisplayPlan,
  mockP10XEligiblePlan,
} from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'
import { paymentPlanInfoTextTemplate } from '@/widgets/payment-plans/templates/payment-plan-info-text/payment-plan-info-text.template'
import { formatEuros } from '@/widgets/payment-plans/utils/format-euros'

type MessageFixture = {
  locales: Record<
    string,
    {
      messages: Record<string, string | Record<string, string>>
      callSites: Record<string, Record<string, string>>
    }
  >
}

const { locales }: MessageFixture = JSON.parse(
  readFileSync(resolve(__dirname, '../../../../test/fixtures/messages.output.json'), 'utf8'),
)

// fr_FR holds only a RangeError.
const LOCALES = Object.keys(locales).filter((locale) => locale !== 'fr_FR')

// Whether Intl puts U+202F, U+00A0 or a space depends on the ICU version.
const normalize = (text: string) => text.replace(/[\u202f\u00a0]/g, ' ')

const renderInfoText = (plan: EligibilityPlanToDisplay, locale = 'fr') =>
  renderTemplate(paymentPlanInfoTextTemplate({ plan, intl: createIntl(locale) }))

const linesOf = (container: HTMLElement) =>
  [...container.querySelectorAll('p')].map((line) => normalize(line.textContent ?? ''))

// The dates are inputs of the fixture's call sites.
const dueOn = (plan: EligiblePlan, dueDate: number): EligiblePlan => ({
  ...plan,
  payment_plan: plan.payment_plan.map((installment) => ({ ...installment, due_date: dueDate })),
})
// 1 January 2022, 00:00 UTC
const JANUARY_FIRST = 1640995200
const payLater = dueOn(
  eligiblePlanBuilder().withPurchaseAmount(150_00).withInstallmentsCount(1).withDeferredMonths(1),
  JANUARY_FIRST,
)
const payLaterWithFees = dueOn(
  eligiblePlanBuilder()
    .withPurchaseAmount(1233_15)
    .withInstallmentsCount(1)
    .withDeferredMonths(1)
    .withFees(1_35),
  JANUARY_FIRST,
)
const payNow = eligiblePlanBuilder().withPurchaseAmount(150_00).withInstallmentsCount(1)
const sameAmounts = eligiblePlanBuilder().withPurchaseAmount(450_00).withInstallmentsCount(3)
// The fees make the first installment 1,234.50 € and the others 150 €.
const twoInstallments = eligiblePlanBuilder()
  .withPurchaseAmount(300_00)
  .withInstallmentsCount(2)
  .withFees(1084_50)
const threeInstallments = eligiblePlanBuilder()
  .withPurchaseAmount(450_00)
  .withInstallmentsCount(3)
  .withFees(1084_50)
const aboveMax = { ...mockP4XAboveMaxDisplayPlan, maxAmount: 150_00 }
const belowMin = { ...mockP10XBelowMinDisplayPlan, minAmount: 1234_50 }

// The badge formats its amounts its own way, which format-euros.test.ts covers.
const fixtureFor = (locale: string) => {
  const { messages, callSites } = locales[locale]
  const message = (id: string, values: Record<string, string>, pluralValue?: number) => {
    const output = messages[`payment-plan-strings.${id}`]
    const text = typeof output === 'string' ? output : output[String(pluralValue)]
    return Object.entries(values).reduce(
      (result, [name, value]) => result.replace(`[${name}]`, value),
      text,
    )
  }
  const callSite = (id: string, input: number) => callSites[`payment-plan-strings.${id}`][input]
  const euros = (cents: number) => formatEuros(createIntl(locale), cents)
  return { message, callSite, euros, noFee: ` ${message('no-fee', {})}` }
}

describe('paymentPlanInfoTextTemplate', () => {
  describe.each(LOCALES)('in %s, like the message fixtures', (locale) => {
    const { message, callSite, euros, noFee } = fixtureFor(locale)

    it.each<[string, EligibilityPlanToDisplay, () => string[]]>([
      [
        'an ineligible plan above its maximum',
        aboveMax,
        () => [
          message('ineligible-greater-than-max', {
            maxAmount: euros(150_00),
          }),
        ],
      ],
      [
        'an ineligible plan below its minimum',
        belowMin,
        () => [
          message('ineligible-lower-than-min', {
            minAmount: euros(1234_50),
          }),
        ],
      ],
      [
        'a Pay Later plan without fees',
        payLater,
        () => [
          message('deferred', {
            totalAmount: euros(150_00),
            dueDate: callSite('deferred-due-date', JANUARY_FIRST * 1000),
          }) + noFee,
        ],
      ],
      [
        'a Pay Later plan with fees',
        payLaterWithFees,
        () => [
          message('deferred', {
            totalAmount: euros(1234_50),
            dueDate: callSite('deferred-due-date', JANUARY_FIRST * 1000),
          }),
        ],
      ],
      [
        'a P1X plan',
        payNow,
        () => [message('pay-amount-now', { totalAmount: euros(150_00) }) + noFee],
      ],
      ['a credit plan, which the link of the badge is enough for', mockP10XEligiblePlan, () => []],
      [
        'installments of the same amount',
        sameAmounts,
        () => [
          message('multiple-installments-same-amount', {
            installmentsCount: '3',
            totalAmount: euros(150_00),
          }) + noFee,
        ],
      ],
      [
        'two installments of different amounts',
        twoInstallments,
        () => [
          message(
            'multiple-installments',
            {
              firstInstallmentAmount: euros(1234_50),
              othersInstallmentAmount: euros(150_00),
            },
            1,
          ),
        ],
      ],
      [
        'three installments of different amounts',
        threeInstallments,
        () => [
          message(
            'multiple-installments',
            {
              firstInstallmentAmount: euros(1234_50),
              othersInstallmentAmount: euros(150_00),
            },
            2,
          ),
        ],
      ],
    ])('should render %s', (_case, plan, expectedLines) => {
      const container = renderInfoText(plan, locale)
      const expected = expectedLines().map(normalize)

      expect(linesOf(container)).toEqual(expected)
      // No whitespace around or between the lines.
      expect(normalize(container.textContent ?? '')).toBe(expected.join(''))
    })
  })

  describe('ineligible plans without amount limits', () => {
    it('should show a maximum of 0€ when the purchase amount is above 0', () => {
      const plan = ineligiblePlanBuilder().withPurchaseAmount(450_00).withInstallmentsCount(4)

      expect(linesOf(renderInfoText(plan))).toEqual(["Jusqu'à 0€"])
    })

    it('should show a minimum of 0€ when the purchase amount is 0', () => {
      const plan = ineligiblePlanBuilder().withInstallmentsCount(4)

      expect(linesOf(renderInfoText(plan))).toEqual(['À partir de 0€'])
    })
  })

  it('should format the amounts as the mockups, in euros whatever the locale', () => {
    expect(linesOf(renderInfoText(sameAmounts))).toEqual(['3 x 150€ (sans frais)'])
    expect(linesOf(renderInfoText(sameAmounts, 'en-GB'))).toEqual(['3 x €150 (free of charge)'])
  })

  it('should format the due date as day, full month and year', () => {
    expect(linesOf(renderInfoText(payLater))[0]).toBe('150€ à payer le 1 janvier 2022 (sans frais)')
  })

  it('should throw an error when no payment_plan is provided', () => {
    expect(() =>
      paymentPlanInfoTextTemplate({
        plan: {
          customer_total_cost_amount: 10,
          customer_total_cost_bps: 10,
          customer_interest: 10,
          customer_fee: 0,
          deferred_days: 10,
          deferred_months: 0,
          eligible: true, // This part is important
          installments_count: 10,
          purchase_amount: 1000,
          transaction_country: 'FR',
          // Also no payment-plan
        },
        intl: createIntl('fr'),
      }),
    ).toThrow(
      'No payment plan provided for payment in 10 installments. Please contact us if you see this error.',
    )
  })

  it.each([
    ['Pay Later', payLater],
    ['P1X', payNow],
    ['PNX', sameAmounts],
  ])('should not show the no-fee mention for a %s plan booked in Belgium', (_kind, plan) => {
    const { noFee } = fixtureFor('fr')
    const lines = linesOf(renderInfoText({ ...plan, transaction_country: 'BE' }))
    expect(lines[0]).not.toContain(noFee.trim())
  })
})
