# JetBrains tools on this box — install and sign-in

Installed 8 Dec 2026 on the Linux box. **No one has signed in and no license codes have been entered or stored here.** The owner redeems the All Products Pack + AI Ultimate codes on their own JetBrains Account, then signs in on this box as below.

## What is already installed (no account required to install)

| Tool | Version | Path |
|---|---|---|
| WebStorm | 2026.3.0.1 (WS-263.7307.348) | `/home/box/.local/opt/WebStorm-263.7307.348` (symlink `/home/box/.local/opt/webstorm`, launcher `/home/box/.local/bin/webstorm`) |
| Air in IDEs plugin | bundled with 2026.3 | `/home/box/.local/opt/webstorm/plugins/air-plugin` |
| Junie CLI | 26.11.4 (build 4231.3) | `/home/box/.local/bin/junie` |
| JetBrains Toolbox | 3.10.0.90010 | binary at `/home/box/.local/bin/jetbrains-toolbox` (not launched yet; first launch opens a GUI login) |

Install archives (not in git): `/workspace/hackathons/cloud9/tooling/`. Checksums verified against JetBrains' published `.sha256` files.

`~/.local/bin` is on `PATH` in this environment. If a new shell cannot find the commands:

```bash
export PATH="$HOME/.local/bin:$PATH"
```

There is no supported fully headless license activation for WebStorm or Junie. Each one opens a **browser login** to a JetBrains Account. Do not paste license codes into chat, tickets, git, or env files on this box; redeem them in the account, then log in.

## Sign-in steps the owner must do on this box's desktop

The box display is `DISPLAY=:8`. Use the box desktop (or an equivalent graphical session), not a raw SSH prompt.

### 1. Activate WebStorm (required first — AI Ultimate needs an IDE / All Products license)

1. In a terminal on the desktop: `webstorm /workspace/hackathons/cloud9/angle-lock`
2. On first start, if a license / trial dialog does not appear, use **Help → Register** (or **Manage Licenses** on the Welcome screen).
3. Under **Get license from**, choose **JetBrains Account**, then click **Log in to JetBrains Account**.
4. The default browser opens `https://account.jetbrains.com/` (or a JetBrains login redirect). Sign in with the **same non-student account** that redeemed the All Products Pack code.
5. Wait for **Authorization successful**, go back to WebStorm, and click **Activate with JetBrains Account**. Confirm WebStorm / All Products Pack is listed and click **Activate**. If it is missing, click **Refresh license list** and confirm the code was redeemed on this account (student licenses will not unlock AI Ultimate).
6. Open this project if it is not already open. Trust the project if asked.

### 2. Turn on AI Ultimate, then Air + Junie inside WebStorm

1. Still in **Help → Register** / the JetBrains AI settings, activate the **AI Ultimate** subscription on this account. Official rules: AI Ultimate needs an already-active IDE license, All Products Pack, trial, or EAP — that is why step 1 comes first.
2. Open the **Air** tool window (bundled in 2026.3: **Air** in the toolbar or tool windows). Start a New Session, and when asked to authorize, pick **JetBrains AI**.
3. Optionally install/authorize the **Junie** agent from Air's agent list using the same account.

### 3. Junie CLI (this box, headless-capable once authed)

In a terminal, in the project:

```bash
cd /workspace/hackathons/cloud9/angle-lock
junie
```

On the welcome screen pick **Continue with JetBrains account**. A browser opens; sign in with the same account. Alternatively, create a token at `https://junie.jetbrains.com/cli` and, only on this machine, run `junie --auth="$JUNIE_API_KEY" "..."` — do not commit or paste that token into chat.

After this, headless jobs work as `junie --auth="$JUNIE_API_KEY" "task"`.

### 4. Toolbox (optional)

`jetbrains-toolbox` launches a GUI. Click **Log in**. If the browser handshake fails: **Troubleshoot → Copy link**, open the link in a browser, sign in, paste the authorization token back into Toolbox. Toolbox can then auto-activate IDEs it manages. WebStorm is already installed standalone, so this is optional.

### 5. Air in the browser (optional)

`https://air.jetbrains.cloud` also needs the same JetBrains Account. Not required if Air in WebStorm works.

## After sign-in

Tell the assistant that sign-in is done (do not send codes). Subsequent feature work (voice callouts, map 2, demo deploy, video, write-up) should go through WebStorm / Air / Junie so `.idea`, `.junie`, and `.air` record real usage.

## Status update — 2026-12-08 (WIB)

- WebStorm is licensed (All Products Pack, until 7 Feb 2027) and JetBrains AI Ultimate is active. Junie runs inside WebStorm through the bundled AIR plugin.
- **Junie CLI does not reuse the IDE/AIR login.** `junie` in non-interactive mode reports "Cannot find authorization". Interactive `junie` → "Continue with JetBrains AI (individual)" prints a browser URL on `https://junie.jetbrains.com/cli-auth?...` with a `redirect_uri` of `http://localhost:<port>` on this box, so the owner must open it in the box's own browser (desktop `DISPLAY=:8`) and approve. No password or token was handled by the assistant.

Repo: https://github.com/Akagami297/angle-lock · Demo: https://akagami297.github.io/angle-lock/
