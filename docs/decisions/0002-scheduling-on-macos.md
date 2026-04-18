# Scheduling: why launchd, and why macOS TCC bit us

The daily crawl is scheduled with macOS **launchd** (see `scripts/daily-crawl.sh`). This note records one specific trap we hit while setting it up, and why we settled on launchd over cloud-agent alternatives.

## The TCC trap

After wiring the plist, the job failed every day for two weeks with exit code `78` (`EX_CONFIG`). The bash script itself ran fine when invoked manually.

The cause was macOS TCC (Transparency, Consent, and Control):

- The script ran as the user, so `cd` / SQLite writes / Playwright all worked once the script started.
- But **`launchd` itself** is what opens the file paths declared in `StandardOutPath` and `StandardErrorPath`. If those paths live under `~/Desktop/`, `~/Documents/`, or `~/Downloads/`, TCC blocks `launchd` — not the script — from creating them. The job exits before it prints anything.

Fix: move the log directory out of TCC-protected locations. We use `~/Library/Logs/aeo-radar/`, which is outside TCC's scope for launchd.

If you keep the project under `~/Desktop/`, the plist template bundled with the repo already writes logs to `~/Library/Logs/aeo-radar/`. Don't redirect them back into `~/Desktop/`.

## Why not a cloud agent (e.g. Claude Desktop "Cowork")

We considered moving the schedule to a cloud-based agent platform, partly for unified monitoring. That path doesn't work for this crawler, for structural reasons, not policy reasons:

- The agent sandbox we tested runs on **Linux ARM64** on the cloud side.
- The crawler depends on darwin-arm64 binaries: Playwright's bundled Chromium for macOS, `/Applications/Google Chrome.app` for the Gemini `launchChannel` trick, `@esbuild/darwin-arm64` for `tsx`.
- A Linux sandbox can read the local SQLite file (we verified), but it cannot execute macOS binaries. No `.npmrc` / `target_platform` workaround rescues this — even if esbuild swaps to Linux, Chrome.app still doesn't exist in the sandbox.

A viable hybrid is: **launchd runs the crawl locally, a cloud agent reads the resulting SQLite file and writes a summary.** The monitoring half doesn't need native binaries. We're not building the monitoring half in OSS v0.1.

## Cross-platform note

On Linux or a CI runner, use `cron`, `systemd` timers, or a scheduled GitHub Action. Those environments don't have the TCC issue. The `daily-crawl.sh` script probes the network before launching Playwright (useful for laptops waking from sleep) and is otherwise platform-agnostic.
