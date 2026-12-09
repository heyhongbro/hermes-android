import type { RoomMember, RoomMemberInput } from '@/lib/gateway/contract.generated'

/**
 * Hermes 1.0.0 edits a hosted room's roster in place (`groups.members.update`): the client sends the
 * whole member list with the revision it read, and the backend refuses the write if the room moved
 * meanwhile. These helpers build that list — pure, so the dedupe rules are testable.
 */

/** The editable shape of the roster, copied from what `groups.state` returned. */
export function memberDrafts(members: RoomMember[] | null | undefined): RoomMemberInput[] {
  return (members ?? []).map((m) => ({
    member_id: m.member_id ?? null,
    profile: m.profile ?? null,
    handle: m.handle ?? null,
    display_name: m.display_name ?? null,
  }))
}

/** Profile names already on the roster (the "add" list hides them). */
export function rosterProfiles(draft: RoomMemberInput[]): Set<string> {
  return new Set(draft.map((m) => m.profile).filter((p): p is string => typeof p === 'string' && p.length > 0))
}

/** Add a profile once; adding one already on the roster is a no-op, not a duplicate row. */
export function addProfileToRoster(
  draft: RoomMemberInput[],
  profile: string,
  displayName?: string | null,
): RoomMemberInput[] {
  if (rosterProfiles(draft).has(profile)) return draft
  return [...draft, { profile, display_name: displayName ?? null }]
}

/** Drop the member at `index`; the caller keeps the rest of the list in order. */
export function removeMemberAt(draft: RoomMemberInput[], index: number): RoomMemberInput[] {
  if (index < 0 || index >= draft.length) return draft
  return draft.filter((_, i) => i !== index)
}
