import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { Plugin } from "@opencode/plugin/tui"
import { createEffect, createMemo, createSignal, onCleanup, Show } from "solid-js"

const run = promisify(execFile)
const endpoint = "https://opencode.ai/inference/go/v1/usage"
const windows = [["5h", "rolling"], ["wk", "weekly"], ["mo", "monthly"]] as const
type UsageWindow = (typeof windows)[number][1]

// Use Python's netrc parser (also used by the EnMaaS wrapper) and look up
// the exact host, never the default entry. The token goes through a pipe,
// not the command line, and is never printed in a TUI error.
const readKey = `
import netrc

entry = netrc.netrc().hosts.get("opencode.ai")
if not entry or not entry[2]:
    raise SystemExit(1)
print(entry[2])
`

async function usageLabel(signal: AbortSignal) {
  const { stdout } = await run("python3", ["-I", "-c", readKey], {
    encoding: "utf8",
    signal,
    timeout: 3_000,
  })
  const response = await fetch(endpoint, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${stdout.trim()}`,
      "User-Agent": "opencode-go-usage-status/1.0",
    },
    redirect: "error",
    signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
  })
  if (!response.ok) throw new Error("Go usage request failed")

  const payload = (await response.json()) as {
    usage?: Partial<Record<UsageWindow, { percent?: number }>>
  }
  const meters = windows.map(([label, key]) => {
    const percent = payload?.usage?.[key]?.percent
    if (typeof percent !== "number" || !Number.isInteger(percent) || percent < 0 || percent > 100) {
      throw new Error("Invalid Go usage meter")
    }
    return `${label} ${percent}%`
  })
  return `[Go used: ${meters.join(" · ")}]`
}

export default Plugin.define({
  id: "ybettan.go-usage",
  setup(context) {
    function GoUsageStatus() {
      const isGo = createMemo(() => context.ui.model.current()?.providerID === "opencode-go")
      const [label, setLabel] = createSignal("[Go usage…]")

      createEffect(() => {
        if (!isGo()) return

        const controller = new AbortController()
        const { signal } = controller
        setLabel("[Go usage…]")

        async function refresh() {
          try {
            const next = await usageLabel(signal)
            if (!signal.aborted) setLabel(next)
          } catch {
            if (!signal.aborted) setLabel("[Go usage unavailable]")
          }
        }

        void refresh()
        const timer = setInterval(() => void refresh(), 60_000)
        onCleanup(() => {
          clearInterval(timer)
          controller.abort()
        })
      })

      return (
        <Show when={isGo()}>
          <text fg={context.theme.text.muted}>{label()}</text>
        </Show>
      )
    }

    const stopHome = context.ui.slot({
      append: "home.footer.status",
      render: () => <GoUsageStatus />,
    })
    const stopSession = context.ui.slot({
      append: "session.composer.top",
      render: () => (
        <box flexDirection="row" justifyContent="flex-end">
          <GoUsageStatus />
        </box>
      ),
    })
    return () => {
      stopHome()
      stopSession()
    }
  },
})
