import type { Meta, StoryContext, StoryObj } from '@storybook/web-components-vite'
import { waitFor } from 'storybook/test'

import { ApiMode, Widgets } from '@/index'
import type { ModalOptions } from '@/public-api/public-api.types'
import { Locale } from '@/shared/i18n/i18n.const'
import {
  mockPlaygroundApi,
  type PlaygroundArgs,
  playgroundArgs,
  playgroundArgTypes,
  toConfigPlans,
} from '@/test/storybook/playground'

// Only the public API, as merchants use it. The template stories show each state of the modal,
// so this file keeps the playground alone.

type Args = Omit<ModalOptions, 'container' | 'clickableSelector' | 'plans'> & PlaygroundArgs

const CONTAINER_ID = 'alma-modal'
const OPEN_BUTTON_ID = 'alma-modal-open'

// Shared by every render, so add() replaces the open modal when a control changes
const container = document.createElement('div')
container.id = CONTAINER_ID

const queryModal = <E extends Element = Element>(selector: string) =>
  document.querySelector('alma-eligibility-modal')?.shadowRoot?.querySelector<E>(selector)

const isModalOpen = () => !!queryModal('[data-testid="modal-close-button"]')

const waitForModal = ({ args }: StoryContext<Args>) =>
  waitFor(() => {
    const isLoading = !!queryModal('[data-testid="loader"]')
    if (!isModalOpen() || (isLoading && args.apiResponse !== 'Request never answers')) {
      throw new Error('Still loading')
    }
  })

const meta = {
  args: {
    purchaseAmount: 45000,
    locale: Locale.fr,
  },
  parameters: { fullViewport: true },
  render: ({ apiResponse, transactionCountry, plans, ...options }) => {
    const openButton = document.createElement('button')
    openButton.id = OPEN_BUTTON_ID
    openButton.textContent = 'Open the modal'

    const page = document.createElement('div')
    page.append(openButton, container)

    // add() needs the page in the document, and Storybook inserts it right after render returns
    queueMicrotask(() =>
      Widgets.initialize('merchant_storybook', ApiMode.TEST)
        .add(Widgets.Modal, {
          ...options,
          plans: toConfigPlans(plans),
          container: `#${CONTAINER_ID}`,
          clickableSelector: `#${OPEN_BUTTON_ID}`,
        })
        ?.open(),
    )
    return page
  },
  play: waitForModal,
} satisfies Meta<Args>

export default meta

type Story = StoryObj<Args>

// Not snapshotted
export const Playground: Story = {
  args: { ...playgroundArgs, cards: [] },
  argTypes: playgroundArgTypes,
  parameters: { chromatic: { disableSnapshot: true } },
  beforeEach: mockPlaygroundApi,
}
