import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { html } from 'lit'

import {
  type SkeletonLineParams,
  skeletonLineStyles,
  skeletonLineTemplate,
} from '@/shared/templates/skeleton-line/skeleton-line.template'

const meta: Meta<SkeletonLineParams> = {
  parameters: { shadowStyles: skeletonLineStyles },
  // The root class gives it the custom properties.
  render: (args) => html`<div class="root">${skeletonLineTemplate(args)}</div>`,
}

export default meta

type Story = StoryObj<SkeletonLineParams>

export const Medium: Story = { args: { height: 'md', width: 'full' } }

export const Small: Story = { args: { height: 'sm', width: 'full' } }

export const Short: Story = { args: { height: 'sm', width: 'short' } }
