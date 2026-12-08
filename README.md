[![fedora](https://github.com/ybettan/MyLinuxConfig/actions/workflows/fedora.yaml/badge.svg?branch=master)](https://github.com/ybettan/MyLinuxConfig/actions/workflows/fedora.yaml)
[![ubuntu](https://github.com/ybettan/MyLinuxConfig/actions/workflows/ubuntu.yaml/badge.svg?branch=master)](https://github.com/ybettan/MyLinuxConfig/actions/workflows/ubuntu.yaml)
[![macos](https://github.com/ybettan/MyLinuxConfig/actions/workflows/macos.yaml/badge.svg?branch=master)](https://github.com/ybettan/MyLinuxConfig/actions/workflows/macos.yaml)

# Instructions

Just run Makefile targets.

For the complete installation locally run
```
make --ignore-errors all
```
Since we are configuring everything only after installation packages, then we
want to ignore errors in order to execute the `configure` target.
    
 
## `.netrc` (one-time setup)

OpenCode EnMaaS reads the gateway key from `~/.netrc` without exporting it into
the shell environment.

Create `~/.netrc` once per machine by copying it from the `osac` SSH host, which
already holds the EnMaaS and Jira entries:

```bash
ssh osac 'cat /root/.netrc' > ~/.netrc
chmod 600 ~/.netrc
```

This is a manual step: it is not part of `make all`, and `.netrc` is never
tracked in this repository. If EnMaaS returns `401 Unauthorized`, replace the
`api.enmaas.devshift.net` entry with a valid EnMaaS key.

## OpenCode private (default)

`make link` links the private profile config from `dotfiles/opencode/opencode.json`
to `~/.config/opencode/opencode/opencode.json`.

Start it with:

```bash
opencode
```

The function isolates the profile by setting the `XDG_CONFIG_HOME`,
`XDG_DATA_HOME`, `XDG_STATE_HOME`, and `XDG_CACHE_HOME` directories to their
defaults and running `opencode --standalone`. This keeps the private profile in
use even when launched from a shell that inherited the EnMaaS `XDG_*` variables.

It defaults to `openai/gpt-6-luna` at `xhigh` reasoning with a 872k context
window. Connect the private OpenAI account once with `/connect` and choose
**Sign in with ChatGPT**.

## OpenCode EnMaaS (corporate)

`make link` links the EnMaaS profile config from
`dotfiles/opencode/enmaas.opencode.json` to
`~/.config/opencode-enmaas/opencode/opencode.json`.

Start the profile with:

```bash
opencode-enmaas
```

The function reads the key from `~/.netrc` and runs `opencode --standalone` with
fully isolated directories:

| Variable | Purpose |
| --- | --- |
| `ENMAAS_KEY` | Provider credential declared in `providers.enmaas.env`; scoped to this command. |
| `XDG_CONFIG_HOME` | Profile config (`opencode.json`). |
| `XDG_DATA_HOME` | Database, sessions, snapshots, logs. |
| `XDG_STATE_HOME` | Service registration and prompt history. |
| `XDG_CACHE_HOME` | Caches. |

`--standalone` runs a private server tied to this TUI, so it always sees
`ENMAAS_KEY` and this profile's directories instead of a shared server started
with different settings.
