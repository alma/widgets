import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { html, unsafeCSS } from 'lit'

import { loadFonts } from '@/shared/fonts/load-fonts'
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
  { token: 'surface-strong', primitive: 'gray-600' },
  { token: 'border-focus', primitive: 'blue-600' },
  { token: 'border-hover', primitive: 'orange-alma' },
  { token: 'text-colored', primitive: 'orange-600' },
]

// Figma names each token differently, so the story shows the mapping.
const SPACINGS = [
  { token: 'spacing-2xs', figma: 'spacing/4' },
  { token: 'spacing-xs', figma: 'spacing/8' },
  { token: 'spacing-sm', figma: 'spacing/12' },
  { token: 'spacing-md', figma: 'spacing/16' },
  { token: 'spacing-lg', figma: 'spacing/20' },
  { token: 'spacing-xl', figma: 'spacing/24' },
  { token: 'spacing-2xl', figma: 'spacing/32' },
]

const SHADOWS = [
  { token: 'shadow-sm', figma: 'Small shadow' },
  { token: 'shadow-md', figma: 'Regular shadow' },
]

const meta: Meta = {
  parameters: { shadowStyles: unsafeCSS(tokensStoryCss) },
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
      <p class="sample inter-bold">Inter Bold, paragraph sm</p>
    </div>
  `,
}

export default meta

type Story = StoryObj

export const ColorsAndFonts: Story = {}

export const SpacingAndShadows: Story = {
  render: () => html`
    <div class="root tokens">
      <ul class="spacings">
        ${SPACINGS.map(
          ({ token, figma }) => html`
            <li class="spacing">
              <span class="spacing-bar ${token}"></span>
              <span>
                --alma-${token}
                <span class="primitive">${figma}</span>
              </span>
            </li>
          `,
        )}
      </ul>
      <ul class="shadows">
        ${SHADOWS.map(
          ({ token, figma }) => html`
            <li class="shadow ${token}">
              --alma-${token}
              <span class="primitive">${figma}</span>
            </li>
          `,
        )}
      </ul>
    </div>
  `,
}
