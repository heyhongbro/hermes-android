import { router, Stack, useLocalSearchParams } from 'expo-router'
import { ArrowUp, Octagon, Plus, Settings2, Trash2, Users, X } from '@/components/icons'
import { useMemo, useState } from 'react'
import { FlatList, Platform, StyleSheet, TextInput, View } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Markdown } from '@/components/chat/Markdown'
import {
  Badge,
  Button,
  confirm,
  IconButton,
  Loading,
  Row,
  Segmented,
  Sheet,
  Text,
  TextField,
  toast,
  toastError,
} from '@/components/ui'
import { useT } from '@/i18n'
import { relativeTime } from '@/lib/format'
import type { RoomContext, RoomEvent, RoomMemberInput } from '@/lib/gateway/contract.generated'
import { useRpc } from '@/lib/hooks'
import { addProfileToRoster, memberDrafts, removeMemberAt, rosterProfiles } from '@/lib/rooms'
import { rpc, useProfile } from '@/lib/hermes'
import { queryClient } from '@/lib/query'
import { font, radius, space, useTheme } from '@/theme'

function eventText(e: RoomEvent) {
  const p = e.payload as Record<string, unknown>
  if (typeof p.text === 'string') return p.text
  if (typeof p.content === 'string') return p.content
  if (typeof p.message === 'string') return p.message
  return ''
}

export default function RoomScreen() {
  const t = useT()
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { id } = useLocalSearchParams<{ id: string }>()
  const profile = useProfile()
  const state = useRpc(['groups', 'state', id], 'groups.state', { room_id: id, profile }, { refetchInterval: 5000 })
  const log = useRpc(['groups', 'log', id], 'groups.log', { room_id: id, since_seq: 0, limit: 500, profile }, { refetchInterval: 2500 })
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [membersOpen, setMembersOpen] = useState(false)
  const [contextOpen, setContextOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState<RoomMemberInput[]>([])
  const [purpose, setPurpose] = useState('')
  const [notes, setNotes] = useState('')
  const [routing, setRouting] = useState<'everyone' | 'lead' | 'auto'>('auto')
  const profiles = useRpc(['profiles'], 'profiles.list', { profile }, { enabled: membersOpen })
  const events = useMemo(
    () => [...(log.data?.events ?? [])].filter((e) => e.kind.startsWith('message.') || eventText(e)).reverse(),
    [log.data],
  )

  const room = state.data?.room
  const context: RoomContext | undefined = state.data?.context ?? undefined
  const eventId = () => `android-${Date.now()}`
  const inRoom = rosterProfiles(draft)

  function openMembers() {
    // 1.0.0 edits an idle room's roster in place: send the whole list back with the revision
    // the room was read at, so a concurrent change is refused instead of silently overwritten.
    setDraft(memberDrafts(room?.members))
    setMembersOpen(true)
  }

  async function saveMembers() {
    if (!room) return
    setSaving(true)
    try {
      await rpc().request('groups.members.update', {
        room_id: id,
        event_id: eventId(),
        expected_revision: room.revision,
        members: draft,
        profile,
      })
      await queryClient.invalidateQueries({ queryKey: ['groups'] })
      setMembersOpen(false)
    } catch (e) {
      toastError(e)
    } finally {
      setSaving(false)
    }
  }

  function openContext() {
    setPurpose(context?.purpose ?? '')
    setNotes(context?.notes ?? '')
    setRouting(context?.routing ?? 'auto')
    setContextOpen(true)
  }

  async function saveContext() {
    setSaving(true)
    try {
      await rpc().request('groups.context', {
        room_id: id,
        event_id: eventId(),
        purpose: purpose.trim(),
        notes: notes.trim(),
        routing,
        profile,
      })
      await queryClient.invalidateQueries({ queryKey: ['groups'] })
      setContextOpen(false)
      toast(t('Room brief saved'), 'success')
    } catch (e) {
      toastError(e)
    } finally {
      setSaving(false)
    }
  }

  async function send() {
    if (!text.trim()) return
    setSending(true)
    try {
      await rpc().request('groups.send', {
        room_id: id,
        event_id: `android-${Date.now()}`,
        payload: { text: text.trim(), thread_id: 'main' },
        profile,
      })
      setText('')
      await queryClient.invalidateQueries({ queryKey: ['groups', 'log', id] })
    } catch (e) {
      toastError(e)
    } finally {
      setSending(false)
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen
        options={{
          title: room?.name ?? t('Room'),
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              <IconButton
                icon={Octagon}
                label={t('Stop the room')}
                onPress={() => rpc().request('groups.stop', { room_id: id, profile }).catch(toastError)}
              />
              <IconButton
                icon={Trash2}
                label={t('Disband')}
                onPress={async () => {
                  if (
                    !(await confirm(t('Disband this room?'), t('Work stops and the room cannot be reused.'), {
                      destructive: true,
                      confirmLabel: t('Disband'),
                    }))
                  )
                    return
                  try {
                    await rpc().request('groups.disband', { room_id: id, profile })
                    await queryClient.invalidateQueries({ queryKey: ['groups'] })
                    router.back()
                  } catch (e) {
                    toastError(e)
                  }
                }}
              />
            </View>
          ),
        }}
      />
      {room ? (
        <View style={{ gap: space.sm, padding: space.md }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
            {room.members.map((m, i) => (
              <Badge key={i} label={String(m.display_name || m.handle || m.profile)} tone="info" />
            ))}
            {state.data?.driver_status ? (
              <Badge label={String((state.data.driver_status as { state?: string }).state ?? 'idle')} />
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button size="sm" variant="secondary" icon={Users} label={t('Members')} onPress={openMembers} />
            <Button size="sm" variant="secondary" icon={Settings2} label={t('Room brief')} onPress={openContext} />
          </View>
          {context?.purpose ? (
            <Text variant="caption" tone="muted" numberOfLines={2}>
              {context.purpose}
            </Text>
          ) : null}
        </View>
      ) : null}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        {log.isLoading ? <Loading /> : null}
        <FlatList
          data={events}
          inverted
          keyExtractor={(e) => `${e.seq}`}
          contentContainerStyle={{ padding: space.lg, gap: space.md }}
          renderItem={({ item }) => {
            const mine = item.actor.kind === 'user'
            return (
              <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', gap: 2 }}>
                <Text variant="caption" tone="faint">
                  {mine ? t('You') : item.actor.id} · {relativeTime(item.created_at)}
                </Text>
                <View style={[styles.bubble, { backgroundColor: mine ? c.userBubble : c.surface, borderColor: c.border }]}>
                  <Markdown text={eventText(item) || item.kind} />
                </View>
              </View>
            )
          }}
        />
        <View style={[styles.composer, { borderTopColor: c.border, paddingBottom: insets.bottom + space.sm }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={t('Message the room')}
            placeholderTextColor={c.textFaint}
            multiline
            style={[styles.input, { color: c.text, backgroundColor: c.surface, borderColor: c.border, fontFamily: font.regular }]}
          />
          <IconButton icon={ArrowUp} label={t('Send')} filled onPress={send} disabled={sending || !text.trim()} />
        </View>
      </KeyboardAvoidingView>

      <Sheet visible={membersOpen} onClose={() => setMembersOpen(false)} title={t('Members')}>
        <View style={{ gap: space.md, paddingBottom: space.lg }}>
          <Text variant="caption" tone="muted">
            {t('The room keeps its history. Changes apply to the next turn.')}
          </Text>
          {draft.map((m, i) => {
            const name = String(m.display_name || m.handle || m.profile || m.member_id)
            return (
              <Row
                key={m.member_id ?? m.profile ?? i}
                title={name}
                subtitle={String(m.profile ?? '')}
                right={
                  <IconButton
                    icon={X}
                    label={t('Remove {name}', { name })}
                    size={18}
                    onPress={() => setDraft(removeMemberAt(draft, i))}
                  />
                }
                last={i === draft.length - 1}
              />
            )
          })}
          {!draft.length ? (
            <Text variant="small" tone="muted">
              {t('No members yet.')}
            </Text>
          ) : null}
          <Text variant="small" weight="semibold">
            {t('Add a profile')}
          </Text>
          {(profiles.data?.profiles ?? [])
            .filter((row) => !inRoom.has(row.name))
            .map((row, i, all) => (
              <Row
                key={row.name}
                icon={Plus}
                title={row.display_name || row.name}
                subtitle={row.is_default ? t('default') : (row.model ?? undefined)}
                onPress={() => setDraft(addProfileToRoster(draft, row.name, row.display_name || row.name))}
                last={i === all.length - 1}
              />
            ))}
          {profiles.isLoading ? <Loading /> : null}
          <Button label={t('Save members')} loading={saving} onPress={saveMembers} disabled={!draft.length} />
        </View>
      </Sheet>

      <Sheet visible={contextOpen} onClose={() => setContextOpen(false)} title={t('Room brief')}>
        <View style={{ gap: space.md, paddingBottom: space.lg }}>
          <Text variant="caption" tone="muted">
            {t('Every member reads the brief before it answers.')}
          </Text>
          <TextField label={t('Purpose')} value={purpose} onChangeText={setPurpose} placeholder={t('What is this room for?')} />
          <TextField
            label={t('Notes')}
            value={notes}
            onChangeText={setNotes}
            placeholder={t('Constraints, links, definitions of done…')}
            multiline
          />
          <Text variant="small" weight="semibold">
            {t('Who answers')}
          </Text>
          <Segmented
            value={routing}
            onChange={setRouting}
            options={[
              { value: 'auto', label: t('Auto') },
              { value: 'everyone', label: t('Everyone') },
              { value: 'lead', label: t('Lead') },
            ]}
          />
          <Button label={t('Save brief')} loading={saving} onPress={saveContext} />
        </View>
      </Sheet>
    </View>
  )
}

const styles = StyleSheet.create({
  bubble: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.lg,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    maxWidth: '88%',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 140,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    fontSize: 16,
  },
})
