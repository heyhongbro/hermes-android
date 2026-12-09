import type { PlanGauge, Usage } from '@/lib/gateway/contract.generated'

/**
 * The prompt cache's live/cold window and the window-plan allowance, as Hermes 1.0.0 reports them
 * on `session.usage` / `message.complete` (`usage.cache_warm_until`, `usage.plan_gauge`).
 *
 * `cache_warm_until` is an epoch **seconds** deadline, present only while the window is known; the
 * same rules the backend and Desktop use (`prompt_cache_time_left`, `apps/shared/src/usage-tick.ts`)
 * are repeated here so the phone's countdown cannot drift from theirs.
 */

/** Whether the cache is still warm at `nowMs`; undefined while the window is unknown. */
export function promptCacheLive(warmUntil: number | null | undefined, nowMs: number): boolean | undefined {
  return typeof warmUntil === 'number' && Number.isFinite(warmUntil) ? nowMs < warmUntil * 1000 : undefined
}

/** Whole minutes left (`4m`, `1h 5m`), `<1m` in the last minute — one re-render a minute, not a second. */
export function promptCacheTimeLeft(warmUntil: number, nowMs: number): string {
  const remaining = Math.floor(warmUntil - nowMs / 1000)
  if (remaining < 60) return '<1m'
  const minutes = Math.floor(remaining / 60) % 60
  const hours = Math.floor(remaining / 3600)
  return hours ? (minutes ? `${hours}h ${minutes}m` : `${hours}h`) : `${minutes}m`
}

/** The plan allowance in use, 0–1 (`used_bp` is basis points, 10 000 = a full window). */
export function planGaugeFraction(gauge: PlanGauge | null | undefined): number {
  const bp = gauge?.used_bp
  if (typeof bp !== 'number' || !Number.isFinite(bp)) return 0
  return Math.min(1, Math.max(0, bp / 10_000))
}

/**
 * Merge a usage tick into the stored usage.
 *
 * A partial tick keeps what it omits, but a tick that carries `calls` is a complete snapshot: when it
 * omits `plan_gauge` / `cache_warm_until`, that means the allowance or the cache window no longer
 * applies, so the stale value goes with it.
 */
export function mergeUsage(previous: Usage | null, next: Usage | null | undefined): Usage | null {
  if (!next) return previous
  const merged: Usage = { ...(previous ?? {}), ...next }
  if (next.calls !== undefined) {
    for (const key of ['plan_gauge', 'cache_warm_until'] as const) {
      if (next[key] == null) delete merged[key]
    }
  }
  return merged
}
