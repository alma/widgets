import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { html } from 'lit'

import { sharedStyles } from '@/shared/styles/shared-styles.const'
import {
  almaLogoTemplate,
  type AlmaLogoParams,
} from '@/shared/templates/alma-logo/alma-logo.template'

const meta: Meta<AlmaLogoParams> = {
  parameters: { shadowStyles: sharedStyles },
  // The root class gives it the custom properties.
  render: (args) => html`<div class="root">${almaLogoTemplate(args)}</div>`,
}

export default meta

type Story = StoryObj<AlmaLogoParams>

export const Colored: Story = {}

export const Monochrome: Story = {
  args: { color: 'var(--alma-off-black)' },
}
