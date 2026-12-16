import { describe, expect, it } from 'vitest'
import type { Env } from './db'
import { buildMimeMessage, sendGmail } from './gmail'

describe('Gmail campaign headers', () => {
  it('uses the configured display name and Reply-To while keeping the authenticated account as sender', () => {
    const message = buildMimeMessage('account@example.com', {
      to: 'customer@example.net',
      fromName: 'GoFox Support',
      replyTo: 'replies@example.com',
      subject: 'Hello',
      html: '<p>Message</p>',
    })

    expect(message).toContain('From: "GoFox Support" <account@example.com>')
    expect(message).toContain('Reply-To: replies@example.com')
  })

  it('strips line breaks from display names before building headers', () => {
    const message = buildMimeMessage('account@example.com', {
      to: 'customer@example.net',
      fromName: 'Support\r\nBcc: hidden@example.org',
      subject: 'Hello',
      html: '<p>Message</p>',
    })

    expect(message.split('\r\n')).not.toContain('Bcc: hidden@example.org')
    expect(message).toContain('"Support Bcc: hidden@example.org" <account@example.com>')
  })

  it('rejects invalid Reply-To addresses before requesting Gmail credentials', async () => {
    await expect(sendGmail({} as Env, 'org-1', {
      to: 'customer@example.net',
      replyTo: 'not-an-email',
      subject: 'Hello',
      html: '<p>Message</p>',
    })).rejects.toMatchObject({ code: 'INVALID_REPLY_TO', status: 422 })
  })
})
