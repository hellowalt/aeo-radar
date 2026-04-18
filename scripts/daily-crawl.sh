#!/bin/bash
# AEO Radar — Daily headless crawl.
#
# Scheduling example (macOS launchd plist, bundled template at
# scripts/launchd/com.aeo-radar.daily.plist):
#   ~/Library/LaunchAgents/com.aeo-radar.daily.plist
#
# Linux / CI equivalents: cron, systemd timers, GitHub Actions schedule.
#
# Override PROJECT_DIR before running if your checkout lives elsewhere:
#   PROJECT_DIR=/path/to/aeo-radar ./scripts/daily-crawl.sh

PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
LOG_DIR="$PROJECT_DIR/data/logs"
PATH="/usr/local/bin:/opt/homebrew/bin:$HOME/.nvm/versions/node/$(ls $HOME/.nvm/versions/node/ 2>/dev/null | tail -1)/bin:$PATH"

cd "$PROJECT_DIR" || exit 1
mkdir -p "$LOG_DIR"

echo ""
echo "=========================================="
echo "AEO Radar daily crawl — $(date '+%Y-%m-%d %H:%M:%S')"
echo "=========================================="

# Probe the network before launching Playwright — launchd / cron can fire while
# the laptop is still waking from sleep, and the socket stack may not be up yet.
# Hitting Google's 204 endpoint is cheap and widely reachable.
echo ""
echo "Probing network..."
for i in 1 2 3 4 5; do
  if curl -s --max-time 5 https://www.google.com/generate_204 > /dev/null 2>&1; then
    echo "Network ready (attempt $i)"
    break
  fi
  if [ $i -eq 5 ]; then
    echo "ERROR: network still not ready after 5 attempts (50s), aborting"
    exit 1
  fi
  echo "  attempt $i failed, retrying in 10s..."
  sleep 10
done

# Headless stealth crawl — no visible browser, no user interruption.
for platform in chatgpt; do
  echo ""
  echo "--- $platform ---"
  npx tsx src/cli.ts run "$platform" 2>&1 || echo "WARN: $platform crawl failed"
done

echo ""
echo "=========================================="
echo "Daily crawl complete — $(date '+%Y-%m-%d %H:%M:%S')"
echo "=========================================="
