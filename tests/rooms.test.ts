import { describe, expect, it } from 'vitest'

import type { RoomMember } from '@/lib/gateway/contract.generated'
import { addProfileToRoster, memberDrafts, removeMemberAt, rosterProfiles } from '@/lib/rooms'

const members: RoomMember[] = [
  { member_id: 'm1', profile: 'alpha', display_name: 'Alpha', extra_ui: true },
  { member_id: 'm2', handle: 'beta-handle' },
]

describe('memberDrafts', () => {
  it('keeps only the fields groups.members.update accepts', () => {
    expect(memberDrafts(members)).toEqual([
      { member_id: 'm1', profile: 'alpha', handle: null, display_name: 'Alpha' },
      { member_id: 'm2', profile: null, handle: 'beta-handle', display_name: null },
    ])
  })

  it('is empty for a room the backend did not describe', () => {
    expect(memberDrafts(undefined)).toEqual([])
    expect(memberDrafts(null)).toEqual([])
  })
})

describe('rosterProfiles', () => {
  it('collects the profile names, ignoring members that have none', () => {
    expect([...rosterProfiles(memberDrafts(members))]).toEqual(['alpha'])
  })
})

describe('addProfileToRoster', () => {
  it('appends a new profile with its display name', () => {
    const draft = memberDrafts(members)
    expect(addProfileToRoster(draft, 'gamma', 'Gamma')).toHaveLength(3)
    expect(addProfileToRoster(draft, 'gamma', 'Gamma')[2]).toEqual({ profile: 'gamma', display_name: 'Gamma' })
  })

  it('does not add the same profile twice', () => {
    const draft = memberDrafts(members)
    expect(addProfileToRoster(draft, 'alpha', 'Alpha')).toBe(draft)
  })

  it('leaves the input array untouched', () => {
    const draft = memberDrafts(members)
    addProfileToRoster(draft, 'gamma')
    expect(draft).toHaveLength(2)
  })
})

describe('removeMemberAt', () => {
  it('drops exactly one member', () => {
    const draft = memberDrafts(members)
    expect(removeMemberAt(draft, 0).map((m) => m.member_id)).toEqual(['m2'])
  })

  it('ignores an index outside the roster', () => {
    const draft = memberDrafts(members)
    expect(removeMemberAt(draft, 5)).toBe(draft)
    expect(removeMemberAt(draft, -1)).toBe(draft)
  })
})
