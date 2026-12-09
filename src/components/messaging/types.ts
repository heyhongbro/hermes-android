export interface EnvVarSpec {
  key: string
  required: boolean
  is_set: boolean
  redacted_value?: string | null
  description?: string
  prompt?: string
  help?: string
  url?: string | null
  is_password?: boolean
  advanced?: boolean
}
export interface Platform {
  id: string
  name: string
  description?: string
  docs_url?: string
  enabled: boolean
  configured: boolean
  gateway_running: boolean
  state: string
  error_code?: string | null
  error_message?: string | null
  home_channel?: { platform: string; chat_id: string; name?: string } | null
  env_vars: EnvVarSpec[]
}

export const stateTone = (s: string) =>
  s === 'connected'
    ? 'success'
    : s === 'disabled' || s === 'not_configured'
      ? 'default'
      : s === 'fatal' || s === 'startup_failed'
        ? 'danger'
        : 'warn'

/** One catalog platform this profile can add (`/api/messaging/platforms` `available`). */
export interface CatalogPlatform {
  name: string
  title: string
  /** `official` / `verified` / `labs`, as the catalog tiers them. */
  badge: string
  summary: string
  disclosure: string
  /** A `BLOCKED_SENTENCES` key; empty when a pick can install it. */
  blocked: string
  blocked_reason: string
  /** The one shell command that installs it into this home either way. */
  install_command: string
}
