import { defineMessages } from '@/shared/i18n/define-messages'

export const noEligiblePlanMessages = defineMessages({
  minAmount: {
    id: 'eligibility-modal.no-eligibility-min-amount',
    defaultMessage:
      'Aucun plan ne peut être proposé, le montant minimum doit être <strong>supérieur à {minAmount}</strong>.',
  },
  other: {
    id: 'eligibility-modal.no-eligibility-other',
    defaultMessage: "Ce produit n'est éligible à <strong>aucun plan de financement</strong>.",
  },
  failed: {
    id: 'eligibility-modal.no-eligibility',
    defaultMessage: "Oups, il semblerait que la simulation n'ait pas fonctionné.",
  },
})
