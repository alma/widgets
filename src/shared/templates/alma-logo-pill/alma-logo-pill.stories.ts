import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { html } from 'lit'

import { sharedStyles } from '@/shared/styles/shared-styles.const'
import {
  type AlmaLogoPillParams,
  almaLogoPillTemplate,
} from '@/shared/templates/alma-logo-pill/alma-logo-pill.template'

const meta: Meta<AlmaLogoPillParams> = {
  parameters: { shadowStyles: sharedStyles },
  // The root class gives it the custom properties.
  render: (args) => html`<div class="root">${almaLogoPillTemplate(args)}</div>`,
}

export default meta

type Story = StoryObj<AlmaLogoPillParams>

export const SmallOrange: Story = { args: { size: 'sm', monochrome: false } }

export const SmallBlack: Story = { args: { size: 'sm', monochrome: true } }

export const MediumOrange: Story = { args: { size: 'md', monochrome: false } }

export const MediumBlack: Story = { args: { size: 'md', monochrome: true } }

export const LargeOrange: Story = { args: { size: 'lg', monochrome: false } }

export const LargeBlack: Story = { args: { size: 'lg', monochrome: true } }
