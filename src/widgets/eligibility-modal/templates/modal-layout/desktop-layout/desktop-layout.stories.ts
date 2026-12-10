import type { Meta, StoryObj } from '@storybook/web-components-vite'

import { createIntl } from '@/shared/i18n/create-intl'
import { mockCards } from '@/test/fixtures/plans'
import { modalPortalStyles } from '@/widgets/eligibility-modal/controllers/modal-portal.controller'
import {
  loadingIndicatorStyles,
  loadingIndicatorTemplate,
} from '@/widgets/eligibility-modal/templates/loading-indicator/loading-indicator.template'
import {
  type DesktopLayoutParams,
  desktopLayoutStyles,
  desktopLayoutTemplate,
} from '@/widgets/eligibility-modal/templates/modal-layout/desktop-layout/desktop-layout.template'
import { modalShellStyles } from '@/widgets/eligibility-modal/templates/modal-shell/modal-shell.template'

type DesktopLayoutArgs = Omit<DesktopLayoutParams, 'intl' | 'children'>

const meta: Meta<DesktopLayoutArgs> = {
  render: (args, { globals }) =>
    desktopLayoutTemplate({
      ...args,
      children: loadingIndicatorTemplate(),
      intl: createIntl(globals.locale),
    }),
  parameters: {
    modalContainer: 'shell',
    shadowStyles: [
      modalPortalStyles,
      modalShellStyles,
      desktopLayoutStyles,
      loadingIndicatorStyles,
    ],
    chromatic: {
      modes: {
        desktop: { viewport: 'desktop' },
        mobile: { disable: true },
      },
    },
  },
  args: { isCurrentPlanP1X: false, isSomePlanDeferred: false, cards: mockCards },
  globals: { viewport: { value: 'desktop' } },
}

export default meta

type Story = StoryObj<DesktopLayoutArgs>

export const Default: Story = {}

export const WithoutCards: Story = { args: { cards: undefined } }
