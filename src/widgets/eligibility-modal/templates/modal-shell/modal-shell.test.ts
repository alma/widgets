import { screen } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { html } from 'lit'

import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { renderTemplate } from '@/test/utils/render-template'
import {
  type ModalShellParams,
  modalShellTemplate,
} from '@/widgets/eligibility-modal/templates/modal-shell/modal-shell.template'

const intl = createIntl(Locale.fr)

const renderShell = (params: Partial<ModalShellParams> = {}) =>
  renderTemplate(modalShellTemplate({ onClose: vi.fn(), intl, ...params }))

describe('modalShellTemplate', () => {
  it('should render the close button with its type, test ID and classes', () => {
    renderShell()

    const button = screen.getByRole('button', { name: 'Fermer la fenêtre' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveAttribute('data-testid', 'modal-close-button')
    expect(button).toHaveClass('close-button', { exact: true })
  })

  it('should call onClose with the click event', async () => {
    const onClose = vi.fn()
    renderShell({ onClose })

    await userEvent.click(screen.getByTestId('modal-close-button'))

    expect(onClose).toHaveBeenCalledOnce()
    expect(onClose.mock.calls[0][0]).toBeInstanceOf(MouseEvent)
    expect(onClose.mock.calls[0][0]).toHaveProperty('type', 'click')
  })

  it('should render the cross icon without a class', () => {
    renderShell()

    const cross = screen.getByTestId('modal-close-button').querySelector('svg')
    expect(cross).not.toHaveAttribute('class')
  })

  it('should render the children in the content div, after the close button', () => {
    const container = renderShell({ children: html`<p>Plans</p>` })

    const content = container.querySelector('.content')
    expect(content).toHaveClass('content', { exact: true })
    expect(content?.previousElementSibling).toBe(screen.getByTestId('modal-close-button'))
    expect(content).toHaveTextContent('Plans')
  })

  it('should render the footer after the content div', () => {
    const container = renderShell({ footer: html`<div class="legal-footer">Legal</div>` })

    expect(container.querySelector('.content')?.nextElementSibling).toHaveTextContent('Legal')
  })

  it('should render nothing after the content div without a footer', () => {
    const container = renderShell()

    expect(container.querySelector('.content')?.nextElementSibling).toBeNull()
  })
})
