import { describe, expect, it } from 'vitest'

import { PHONE_HANDLED_REQUESTS, phoneAnswer } from '@/lib/gateway/declines'

describe('phoneAnswer', () => {
  it('answers the panes the phone has no surface for with an empty value', () => {
    for (const method of ['preview.act', 'preview.read', 'terminal.read', 'window.read', 'tour']) {
      expect(phoneAnswer(method, true)).toEqual({ result: { value: '' } })
    }
  })

  it('denies a computer-bridge authorization instead of hanging the agent', () => {
    const answer = phoneAnswer('device.authorize', true)
    expect(answer && 'result' in answer ? answer.result : null).toMatchObject({ denied: true })
  })

  it('declines device.exec and theme.* with the not-shown code when the backend allows it', () => {
    for (const method of ['device.exec', 'device.cancel', 'device.release', 'theme.apply', 'theme.pick']) {
      const answer = phoneAnswer(method, true)
      expect(answer && 'error' in answer ? answer.error : null).toEqual({ code: 4404, message: 'not shown' })
    }
  })

  it('says why when the backend would surface the decline', () => {
    const answer = phoneAnswer('device.exec', false)
    expect(answer && 'error' in answer ? answer.error.message : '').toBe('This client cannot answer that request.')
  })

  it('leaves approval, clarify and secrets to the user', () => {
    for (const method of ['approval', 'clarify', 'secret', 'sudo', 'vault.code']) {
      expect(phoneAnswer(method, true)).toBeNull()
    }
  })

  it('lists every method it answers', () => {
    expect([...PHONE_HANDLED_REQUESTS].sort()).toEqual(
      [
        'device.authorize',
        'device.cancel',
        'device.exec',
        'device.release',
        'preview.act',
        'preview.read',
        'terminal.read',
        'theme.apply',
        'theme.pick',
        'tour',
        'window.read',
      ].sort(),
    )
  })
})
