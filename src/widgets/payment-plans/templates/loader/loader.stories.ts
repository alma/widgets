import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { html } from 'lit'

import {
  type LoaderParams,
  loaderStyles,
  loaderTemplate,
} from '@/widgets/payment-plans/templates/loader/loader.template'

const meta: Meta<LoaderParams> = {
  parameters: { shadowStyles: loaderStyles },
  // The root class gives it the custom properties.
  render: (args) => html`<div class="root">${loaderTemplate(args)}</div>`,
}

export default meta

type Story = StoryObj<LoaderParams>

export const Standard: Story = { args: { inline: false } }

export const Inline: Story = { args: { inline: true } }
