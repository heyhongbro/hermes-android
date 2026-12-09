import { describe, expect, it } from 'vitest'

import { mergeUsage, planGaugeFraction, promptCacheLive, promptCacheTimeLeft } from '@/lib/usageWindow'

const at = (iso: string) => Date.parse(iso)

describe('promptCacheLive', () => {
  it('is warm before the deadline and cold at or after it', () => {
    const until = 1_800_000_000
    expect(promptCacheLive(until, (until - 1) * 1000)).toBe(true)
    expect(promptCacheLive(until, until * 1000)).toBe(false)
    expect(promptCacheLive(until, (until + 60) * 1000)).toBe(false)
  })

  it('is unknown when the backend sent no deadline', () => {
    expect(promptCacheLive(null, Date.now())).toBeUndefined()
    expect(promptCacheLive(undefined, Date.now())).toBeUndefined()
    expect(promptCacheLive(Number.NaN, Date.now())).toBeUndefined()
  })
})

describe('promptCacheTimeLeft', () => {
  const until = at('2026-12-10T00:10:00Z') / 1000

  it('counts whole minutes', () => {
    expect(promptCacheTimeLeft(until, at('2026-12-10T00:06:00Z'))).toBe('4m')
    expect(promptCacheTimeLeft(until, at('2026-12-10T00:05:30Z'))).toBe('4m')
  })

  it('shows hours once there is one', () => {
    expect(promptCacheTimeLeft(until, at('2026-12-09T23:05:00Z'))).toBe('1h 5m')
    expect(promptCacheTimeLeft(until, at('2026-12-09T23:10:00Z'))).toBe('1h')
  })

  it('switches to <1m in the last minute and stays there after the deadline', () => {
    expect(promptCacheTimeLeft(until, at('2026-12-10T00:09:30Z'))).toBe('<1m')
    expect(promptCacheTimeLeft(until, at('2026-12-10T00:12:00Z'))).toBe('<1m')
  })
})

describe('planGaugeFraction', () => {
  it('maps basis points onto 0–1 and clamps the ends', () => {
    expect(planGaugeFraction({ id: 'day', label: 'Today', used_bp: 2_500 })).toBe(0.25)
    expect(planGaugeFraction({ id: 'day', label: 'Today', used_bp: 0 })).toBe(0)
    expect(planGaugeFraction({ id: 'day', label: 'Today', used_bp: 12_000 })).toBe(1)
  })

  it('is zero for a provider that has no window plan', () => {
    expect(planGaugeFraction(null)).toBe(0)
    expect(planGaugeFraction(undefined)).toBe(0)
  })
})

describe('mergeUsage', () => {
  it('keeps fields a partial tick omits', () => {
    const merged = mergeUsage({ input: 10, output: 5, avg_tps: 42 }, { input: 12 })
    expect(merged).toEqual({ input: 12, output: 5, avg_tps: 42 })
  })

  it('drops a plan gauge and cache window a complete snapshot no longer reports', () => {
    const previous = { calls: 3, plan_gauge: { id: 'day', label: 'Today', used_bp: 1 }, cache_warm_until: 1_800_000_000 }
    const merged = mergeUsage(previous, { calls: 4, input: 1 })
    expect(merged).toEqual({ calls: 4, input: 1 })
  })

  it('keeps them when the snapshot still carries them', () => {
    const gauge = { id: 'day', label: 'Today', used_bp: 2 }
    const merged = mergeUsage(null, { calls: 1, plan_gauge: gauge, cache_warm_until: 1_800_000_000 })
    expect(merged?.plan_gauge).toEqual(gauge)
    expect(merged?.cache_warm_until).toBe(1_800_000_000)
  })

  it('leaves the previous usage alone when a tick is empty', () => {
    const previous = { input: 3 }
    expect(mergeUsage(previous, null)).toBe(previous)
  })
})
