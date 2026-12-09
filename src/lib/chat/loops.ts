/**
 * `/loop` as Hermes 1.0.0 spells a deferred, unlimited loop.
 *
 * 1.0.0 retired `/heartbeat`: the name now answers a rename notice and runs nothing, and a heartbeat
 * is `/loop <interval> <prompt> --later --forever` (first run one interval from now, no run cap —
 * see `hermes_cli/commands.py::RETIRED_COMMANDS`). Heartbeats saved before the rename keep their row
 * and stay controllable through `heartbeat.*`, which is why that card still exists.
 */
export function deferredLoopCommand(interval: string, prompt: string): string {
  return `/loop ${interval.trim()} ${prompt.trim()} --later --forever`
}
