import { defineMessages } from '@/shared/i18n/define-messages'

export const planSelectorMessages = defineMessages({
  optionAriaLabel: {
    id: 'accessibility.payment-plan.option.aria-label',
    defaultMessage: 'Option de paiement {planDescription}',
  },
  deferredOptionAriaLabel: {
    id: 'accessibility.payment-plan.deferred-option.aria-label',
    defaultMessage: 'Option de paiement {planName}, payer en différé : {deferredTime}',
  },
  payNow: {
    id: 'payment-plan-strings.pay.now.button',
    defaultMessage: 'Payer maintenant',
  },
  deferredDays: {
    id: 'payment-plan-strings.deferred.days',
    defaultMessage: '{days, number} {days, plural, one {jour} other {jours}}',
  },
  deferredMonths: {
    id: 'payment-plan-strings.deferred.months',
    defaultMessage: '{months, number} {months, plural, one {mois} other {mois}}',
  },
  dayAbbreviation: {
    id: 'payment-plan-strings.day-abbreviation',
    defaultMessage: 'J{deferredDays}',
  },
  monthAbbreviation: {
    id: 'payment-plan-strings.month-abbreviation',
    defaultMessage: 'M{deferredMonths}',
  },
})
