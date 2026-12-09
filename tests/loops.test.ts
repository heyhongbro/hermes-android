import { describe, expect, it } from 'vitest'

import { deferredLoopCommand } from '@/lib/chat/loops'

describe('deferredLoopCommand', () => {
  it('spells a heartbeat the way Hermes 1.0.0 accepts it', () => {
    expect(deferredLoopCommand('30m', 'check the deploy')).toBe('/loop 30m check the deploy --later --forever')
  })

  it('never emits the retired /heartbeat name', () => {
    expect(deferredLoopCommand('10m', 'x')).not.toContain('/heartbeat')
  })

  it('trims the prompt the user typed into the dialog', () => {
    expect(deferredLoopCommand(' 1h ', '  summarize the inbox \n')).toBe('/loop 1h summarize the inbox --later --forever')
  })
})
