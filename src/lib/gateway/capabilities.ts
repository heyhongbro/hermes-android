import type { ClientCapabilitiesParams } from './contract.generated'

/** The name this app reports in `client.capabilities` (backend rule: `[a-z0-9][a-z0-9._-]{0,63}`). */
export const CLIENT_NAME = 'hermes-android'

/** What the backend labels turns from this client with; `mobile` is one of its known kinds. */
export const CLIENT_KIND = 'mobile'

/**
 * `client.capabilities` params for this connection.
 *
 * `server_requests` keeps the approval / clarify / secret cards coming. `client` names the app so
 * the backend can attribute a turn to it (attribution only — it never changes what the agent may
 * do). `desktop_local: false` is explicit: this peer is a phone, never the computer Hermes runs
 * on, so the backend must not treat it as the local Desktop.
 */
export function clientCapabilities(appVersion: string): ClientCapabilitiesParams {
  return {
    server_requests: true,
    desktop_local: false,
    client: { name: CLIENT_NAME, version: appVersion, kind: CLIENT_KIND },
  }
}
