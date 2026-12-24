import { defineMessages } from '@/shared/i18n/define-messages'

export const moreInstallmentsMessages = defineMessages({
  withAmount: {
    id: 'eligibility-modal.more-installments',
    defaultMessage: '<strong>+ {count} échéances</strong> de {amount}',
  },
  withoutAmount: {
    id: 'eligibility-modal.more-installments-no-amount',
    defaultMessage: '<strong>+ {count} échéances</strong>',
  },
})
