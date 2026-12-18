import { defineMessages } from '@/shared/i18n/define-messages'

export const plansInlineMessages = defineMessages({
  sectionTitle: {
    id: 'accessibility.payment-plans.section-title',
    defaultMessage: 'Options de paiement disponibles',
  },
  noFee: {
    id: 'payment-plans-inline.no-fee',
    defaultMessage: 'Payez en {plan} sans frais avec {logo}',
  },
  withFees: {
    id: 'payment-plans-inline.with-fees',
    defaultMessage: 'Payez en {plan} avec {logo}',
  },
  payLaterNoFee: {
    id: 'payment-plans-inline.pay-later-no-fee',
    defaultMessage: 'Payez dans {plan} sans frais avec {logo}',
  },
  payLater: {
    id: 'payment-plans-inline.pay-later',
    defaultMessage: 'Payez dans {plan} avec {logo}',
  },
  ineligibleLowerThanMin: {
    id: 'payment-plans-inline.ineligible-lower-than-min',
    defaultMessage: 'Payez avec {logo} à partir de {minAmount}',
  },
  ineligibleGreaterThanMax: {
    id: 'payment-plans-inline.ineligible-greater-than-max',
    defaultMessage: "Payez avec {logo} jusqu'à {maxAmount}",
  },
})
