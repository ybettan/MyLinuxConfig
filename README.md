[![fedora](https://github.com/ybettan/MyLinuxConfig/actions/workflows/fedora.yaml/badge.svg?branch=ci)](https://github.com/ybettan/MyLinuxConfig/actions/workflows/fedora.yaml)
[![ubuntu](https://github.com/ybettan/MyLinuxConfig/actions/workflows/ubuntu.yaml/badge.svg?branch=ci)](https://github.com/ybettan/MyLinuxConfig/actions/workflows/ubuntu.yaml)
[![macos](https://github.com/ybettan/MyLinuxConfig/actions/workflows/macos.yaml/badge.svg?branch=ci)](https://github.com/ybettan/MyLinuxConfig/actions/workflows/macos.yaml)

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

GitHub credentials do not belong in `.netrc`: `gh` reads its login from
`GH_CONFIG_DIR` (see the OpenCode profiles below), not from `.netrc`.

## OpenCode private (default)

The private profile config is tracked at `dotfiles/opencode/opencode.json` and
its TUI settings at `dotfiles/opencode/cli.json`. `make link` links both to
`~/.config/opencode/opencode/`.

Start it with:

```bash
opencode
```

The function isolates the profile by setting the `XDG_CONFIG_HOME`,
`XDG_DATA_HOME`, `XDG_STATE_HOME`, and `XDG_CACHE_HOME` directories to their
defaults and running `opencode --standalone`. This keeps the private profile in
use even when launched from a shell that inherited the EnMaaS `XDG_*` variables.

The private profile configures `openai/gpt-6-luna` with `xhigh` reasoning and an
872k-token context window. Connect the private OpenAI account once with
`/connect` and choose **Sign in with ChatGPT**.

Neither profile pins a default model, so switching between Build and Plan keeps
your selected model.

## OpenCode EnMaaS (corporate)

The EnMaaS profile config is tracked at `dotfiles/opencode/enmaas.opencode.json`
and its TUI settings at `dotfiles/opencode/cli.json`. `make link` links the
config to `~/.config/opencode-enmaas/opencode/opencode.json` and the shared TUI
settings to both profiles.

Start the profile with:

```bash
opencode-enmaas
```

The function reads the key from `~/.netrc` and runs `opencode --standalone` with
fully isolated directories:

| Variable | Purpose |
| --- | --- |
| `ENMAAS_KEY` | Provider credential declared in `providers.enmaas.env`; scoped to this command. |
| `XDG_CONFIG_HOME` | Profile config (`opencode.json`, `cli.json`). |
| `XDG_DATA_HOME` | Database, sessions, snapshots, logs. |
| `XDG_STATE_HOME` | Service registration and prompt history. |
| `XDG_CACHE_HOME` | Caches. |
| `JIRA_CONFIG_FILE` | Normal Jira CLI config (`~/.config/.jira/.config.yml`), or your `JIRA_CONFIG_FILE` override. |
| `GH_CONFIG_DIR` | Shared GitHub CLI config (`~/.config/gh`), or your `GH_CONFIG_DIR` override. |

`--standalone` runs a private server tied to this TUI, so it always sees
`ENMAAS_KEY` and this profile's directories instead of a shared server started
with different settings.

The isolated `XDG_CONFIG_HOME` would otherwise hide the Jira CLI config from
`~/.config/.jira`. Both profiles therefore set `JIRA_CONFIG_FILE` to
`~/.config/.jira/.config.yml`, or to your own `JIRA_CONFIG_FILE` when it is
already set, so `jira` keeps reading its token from `~/.netrc`.

For the same reason, both profiles set `GH_CONFIG_DIR` to `~/.config/gh`, or to
your own `GH_CONFIG_DIR` when it is already set, so `gh` reuses the login from
the terminal instead of looking for one under the isolated `XDG_CONFIG_HOME`.

### Google Workspace MCP (EnMaaS profile)

The EnMaaS profile launches the Google Workspace MCP server through
`~/.local/bin/gws-mcp.sh`. `make configure` copies the tracked launcher
`scripts/gws-mcp.sh` there.

The config resolves the command as `{env:HOME}/.local/bin/gws-mcp.sh`, and the
launcher finds `uvx` in `~/.local/share/bin`, `~/.local/bin`, or `PATH`, so the
same config works for different users and home directories. `make all` installs
`uv`, which provides `uvx`, through `scripts/install_packages.sh`.

Each machine needs the OAuth client credentials, which are intentionally not
tracked in this repository:

```bash
install -d -m 700 ~/.config/opencode-enmaas
# Copy from an already configured machine.
scp <configured-host>:.config/opencode-enmaas/google-mcp.env \
    ~/.config/opencode-enmaas/google-mcp.env
chmod 600 ~/.config/opencode-enmaas/google-mcp.env
```

The file must define `GOOGLE_OAUTH_CLIENT_ID` and
`GOOGLE_OAUTH_CLIENT_SECRET`. The first tool call may ask for a Google sign-in;
the cached credentials live under `~/.google_workspace_mcp/`.

## OpenCode TUI keybindings

Both profiles map `Ctrl+u` / `Ctrl+d` to half-page transcript scrolling,
matching nvim and tmux. `Ctrl+g` jumps to the last message. The conflicting
default bindings are remapped:

- `Ctrl+Alt+u` deletes to the start of the line.
- `Delete` and `Shift+Delete` delete characters.
- `Ctrl+c` and `<leader>q` exit.
- `<leader>d` deletes a session.

These keys scroll inside OpenCode's full TUI. tmux copy mode still cannot see
the full transcript because the TUI owns it internally; `opencode mini` writes
the whole transcript to normal scrollback if that behavior is needed.

## OpenCode plugins

`make link` links the shared `dotfiles/opencode/plugins/` directory into both
profiles' config directories, so a plugin added there loads for `opencode` and
`opencode-enmaas` without further linking. If an older per-plugin `plugins/`
directory still exists, move it aside once and rerun `make link`.

## OpenCode commands

`make link-ai` symlinks the Markdown files in `ai/commands/` individually into
`~/.opencode/commands/`, shared by both OpenCode profiles. `make link` and
`make all` include this step. Existing commands are not overwritten; the
linker reports any conflicting path so you can move it aside.

Edit `ai/commands/pr.md` to update `/pr review`, `/pr revise`, or
`/pr fix-comments`. The command uses the active session's workspace, so starting
OpenCode in an OSAC checkout still gives it that repository's context.
If you have an older OSAC-local `.opencode/commands/pr.md`, verify the shared
command loads from another workspace, then move the project copy out of
`.opencode/commands/` as a backup. Otherwise the project copy overrides the
shared command.

## OpenCode profile indicator

The `opencode` and `opencode-enmaas` wrappers export `OPENCODE_PROFILE_NAME`
(`private` or `enmaas`). The plugin at
`dotfiles/opencode/plugins/profile/tui.tsx` reads it and renders
`[profile: <name>]` in the prompt footer status row, so the active profile
stays visible for the whole session. The indicator is hidden when the
variable is not set.

## OpenCode Go quota indicator

When an OpenCode Go model is selected, both profiles show the percentage of
the shared Go allowance used in the 5-hour, weekly, and monthly windows.
The badge appears in the home footer or above the session prompt and
refreshes once a minute while visible.

Add a `machine opencode.ai` entry to `~/.netrc` with `login opencode` and
your Go-subscribed OpenCode Console API token as the `password`. Keep the
file at mode `600`. The plugin uses only that entry and calls OpenCode's
usage endpoint directly; it doesn't send prompts or contact EnMaaS.

## OpenCode tmux attention alerts

The TUI plugin at `dotfiles/opencode/plugins/tmux-attention/tui.ts` rings the
terminal bell from its pane when a turn finishes or fails, or when a session or
one of its subagents needs an approval or question answered. tmux's built-in
`monitor-bell` then highlights the window label in red using the existing
`window-status-bell-style`; selecting the window clears it. OpenCode's own
notification and sound alerts are untouched. The plugin loads in both profiles
through the shared `dotfiles/opencode/plugins/` directory.

When OpenCode runs over SSH and tmux runs only on your local machine, install
the plugin on the SSH host and create an empty `tmux-attention-ssh` file next
to that profile's `cli.json`. For example, for EnMaaS, run this on the SSH host:

```sh
touch ~/.config/opencode-enmaas/opencode/tmux-attention-ssh
```

With that file present, a TUI running directly in an SSH terminal sends bells
through SSH without checking which local tmux window is selected. The usual
background-window check still applies when OpenCode itself runs inside tmux.
