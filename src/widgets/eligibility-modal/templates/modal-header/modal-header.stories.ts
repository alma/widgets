import type { Meta, StoryObj } from '@storybook/web-components-vite'

import { createIntl } from '@/shared/i18n/create-intl'
import { mockCards } from '@/test/fixtures/plans'
import {
  type ModalHeaderParams,
  modalHeaderStyles,
  modalHeaderTemplate,
} from '@/widgets/eligibility-modal/templates/modal-header/modal-header.template'

type ModalHeaderArgs = Omit<ModalHeaderParams, 'intl'>

const meta: Meta<ModalHeaderArgs> = {
  render: (args, { globals }) => modalHeaderTemplate({ ...args, intl: createIntl(globals.locale) }),
  parameters: { modalContainer: true, shadowStyles: modalHeaderStyles },
}

export default meta

type Story = StoryObj<ModalHeaderArgs>

export const WithCards: Story = { args: { cards: mockCards } }

// The merchant gave no card, so the header ends with the subtitle.
export const WithoutCards: Story = { args: { cards: [] } }
