// Ring the terminal bell when a session in this TUI needs attention, so tmux
// marks the window label red until the window is selected again. OpenCode's
// built-in attention alerts use system notifications and sounds, which tmux
// cannot observe; the terminal bell is what tmux's monitor-bell reacts to.
//
// Alerts fire when a top-level turn finishes or fails, or when a session or
// one of its subagents asks for an approval or form input. Only sessions
// shown in this TUI (the current route or an open tab) alert, and only while
// this pane's tmux window is in the background without an existing bell flag.
import { execFile } from "node:child_process"
import { writeSync } from "node:fs"
import { Plugin } from "@opencode/plugin/tui"

export default Plugin.define({
  id: "ybettan.tmux-attention",
  setup(context) {
    const pane = process.env.TMUX_PANE
    if (!process.env.TMUX || !pane || !/^%\d+$/.test(pane) || !process.stdout.isTTY) {
      return
    }

    let disposed = false
    let checking = false

    // A session belongs to this TUI when it is the current route or an open
    // tab. Approval and form events may come from a subagent, so those also
    // match any child of a known session.
    function tracksSession(sessionID: string, includeChildren: boolean) {
      const ids = context.ui.tabs.enabled()
        ? context.ui.tabs.list().map((tab) => tab.sessionID)
        : []
      const route = context.ui.router.current()
      if (route.type === "session") ids.push(route.sessionID)

      const roots = new Set(ids.map((id) => context.data.session.root(id) ?? id))
      for (const root of roots) {
        if (root === sessionID) return true
        if (includeChildren && context.data.session.family(root).some((id) => id === sessionID)) {
          return true
        }
      }
      return false
    }

    // Ring once per attention event, and only when the window is in the
    // background and not already flagged. tmux clears the flag when the
    // window is selected, which re-arms the alert.
    function alert(sessionID: string, includeChildren: boolean) {
      if (disposed || checking || !tracksSession(sessionID, includeChildren)) return
      checking = true

      execFile(
        "tmux",
        ["display-message", "-p", "-t", pane!, "#{window_active} #{window_bell_flag}"],
        { encoding: "utf8", timeout: 1000, maxBuffer: 1024 },
        (error, output) => {
          checking = false
          if (disposed || error || output.trim() !== "0 0") return
          try {
            writeSync(1, "\x07")
          } catch {
            // A failed bell must not interrupt the TUI.
          }
        },
      )
    }

    const unsubscribe = [
      context.data.on("session.execution.succeeded", (event) => alert(event.data.sessionID, false)),
      context.data.on("session.execution.failed", (event) => alert(event.data.sessionID, false)),
      context.data.on("permission.asked", (event) => alert(event.data.sessionID, true)),
      context.data.on("form.created", (event) => alert(event.data.form.sessionID, true)),
    ]

    return () => {
      disposed = true
      for (const stop of unsubscribe) stop()
    }
  },
})
