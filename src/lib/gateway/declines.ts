/**
 * Server→client requests this app answers itself instead of showing a card.
 *
 * Two kinds live here:
 *
 * - **Panes the phone has no surface for** (`preview.*`, `terminal.read`, `window.read`, `tour`):
 *   answered with an empty value, exactly as before 1.0.0.
 * - **Hermes 1.0's computer bridge** (`device.*`) and its **desktop theme preview** (`theme.*`):
 *   `device.exec` runs a shell on the machine running Hermes Desktop under a grant that Desktop's
 *   own main process minted, and `theme.pick` previews a skin in the desktop window. A phone is
 *   neither, so it declines at once — the agent gets an answer instead of waiting out its timeout,
 *   and the card never appears where nobody can act on it.
 */

/** The decline a backend that advertises `declines_not_shown` renders as "not shown". */
export const NOT_SHOWN_CODE = 4404

const EMPTY_VALUE: Record<string, unknown> = {
  'preview.act': { value: '' },
  'preview.read': { value: '' },
  'terminal.read': { value: '' },
  'window.read': { value: '' },
  tour: { value: '' },
}

/** `device.authorize` takes a denial as its own answer; a shell request has no fallback value. */
const AUTHORIZE_DENIED = { denied: true, reason: 'This client is a phone, not the Hermes computer.' }

/** Every method answered here without involving the user. */
export const PHONE_HANDLED_REQUESTS: ReadonlySet<string> = new Set([
  ...Object.keys(EMPTY_VALUE),
  'device.authorize',
  'device.cancel',
  'device.exec',
  'device.release',
  'theme.apply',
  'theme.pick',
])

export type PhoneAnswer = { result: unknown } | { error: { code: number; message: string } }

/**
 * The frame to answer `method` with, or null when it needs a real card.
 *
 * `declinesNotShown` comes from `client.capabilities`: when the backend sets it, an error answer is
 * recorded as a decline the user is not shown, so declining is the quiet path rather than a toast.
 */
export function phoneAnswer(method: string, declinesNotShown: boolean): PhoneAnswer | null {
  const empty = EMPTY_VALUE[method]
  if (empty) return { result: empty }
  if (method === 'device.authorize') return { result: AUTHORIZE_DENIED }
  if (!PHONE_HANDLED_REQUESTS.has(method)) return null
  return {
    error: {
      code: NOT_SHOWN_CODE,
      message: declinesNotShown ? 'not shown' : 'This client cannot answer that request.',
    },
  }
}
