import type { Decorator } from '@storybook/web-components-vite'
import { html } from 'lit'

// Chromatic crops a snapshot to the page's elements, and a backdrop is not one, so the snapshot
// shrinks around the modal and the modal looks off-centre. This covers the viewport, and the
// padding keeps the content where the body's padding puts it.
export const fullViewportTemplate = (content: unknown) =>
  html`<div style="position: fixed; inset: 0; padding: 16px">${content}</div>`

// For the stories that open the widget's modal on a page.
export const withFullViewport: Decorator = (story, { parameters }) =>
  parameters.fullViewport ? fullViewportTemplate(story()) : story()
