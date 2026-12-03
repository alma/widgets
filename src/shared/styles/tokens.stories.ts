import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { html, unsafeCSS } from 'lit'

import { loadFonts } from '@/shared/fonts/load-fonts'
import { sharedStyles } from '@/shared/styles/shared-styles.const'
import tokensStoryCss from '@/shared/styles/tokens.stories.css?inline'

const USAGE_COLORS = [
  { token: 'text-default', primitive: 'gray-900' },
  { token: 'text-secondary', primitive: 'gray-800' },
  { token: 'text-alma', primitive: 'orange-alma' },
  { token: 'icon-default', primitive: 'gray-900' },
  { token: 'icon-alma', primitive: 'orange-alma' },
  { token: 'icon-inverted', primitive: 'foundation-white' },
  { token: 'border-default', primitive: 'gray-600' },
  { token: 'surface-default', primitive: 'gray-default' },
  { token: 'surface-white', primitive: 'foundation-white' },
  { token: 'surface-black', primitive: 'foundation-black' },
  { token: 'surface-page-background', primitive: 'gray-page' },
]

const meta: Meta = {
  parameters: { shadowStyles: [sharedStyles, unsafeCSS(tokensStoryCss)] },
  // The widget's elements load the fonts when they connect, and this story renders none of them.
  beforeEach: () => {
    loadFonts()
  },
  render: () => html`
    <div class="root tokens">
      <ul class="colors">
        ${USAGE_COLORS.map(
          ({ token, primitive }) => html`
            <li class="color">
              <span class="swatch ${token}"></span>
              <span>
                --alma-${token}
                <span class="primitive">--alma-${primitive}</span>
              </span>
            </li>
          `,
        )}
      </ul>
      <p class="sample argent">Argent CF DemiBold, h2</p>
      <p class="sample inter-regular">Inter Regular, paragraph sm</p>
      <p class="sample inter-semi-bold">Inter SemiBold, paragraph sm</p>
    </div>
  `,
}

export default meta

type Story = StoryObj

export const ColorsAndFonts: Story = {}
