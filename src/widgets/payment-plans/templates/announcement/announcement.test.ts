import { renderTemplate } from '@/test/utils/render-template'
import { announcementTemplate } from '@/widgets/payment-plans/templates/announcement/announcement.template'

const renderAnnouncement = (text: string) =>
  renderTemplate(announcementTemplate({ text })).firstElementChild as HTMLElement

describe('announcementTemplate', () => {
  it('should be a root of its own, hidden by its class', () => {
    expect(renderAnnouncement('')).toHaveClass('root', 'announce-text')
  })

  it('should hold the text alone, with no whitespace around it', () => {
    expect(renderAnnouncement('Plan sélectionné : 3x').textContent).toBe('Plan sélectionné : 3x')
    expect(renderAnnouncement('').textContent).toBe('')
  })
})
