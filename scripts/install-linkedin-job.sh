#!/bin/bash
# Schedules scripts/linkedin-latest.sh daily at 09:15 on this Mac with launchd (missed runs run at wake).
# Remove: launchctl bootout gui/$(id -u)/com.kashanhaider.linkedin-latest
set -euo pipefail
LABEL=com.kashanhaider.linkedin-latest
SCRIPT="$(cd "$(dirname "$0")" && pwd)/linkedin-latest.sh"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
TOOLPATH="$(dirname "$(command -v ego-browser)"):$(dirname "$(command -v gh)"):$(dirname "$(command -v node)"):/usr/bin:/bin:/usr/sbin:/sbin"
cat > "$PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array><string>/bin/bash</string><string>$SCRIPT</string></array>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>$TOOLPATH</string></dict>
  <key>StartCalendarInterval</key><dict><key>Hour</key><integer>9</integer><key>Minute</key><integer>15</integer></dict>
  <key>StandardOutPath</key><string>$HOME/Library/Logs/linkedin-latest.log</string>
  <key>StandardErrorPath</key><string>$HOME/Library/Logs/linkedin-latest.log</string>
</dict></plist>
PLIST
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "installed $LABEL (daily 09:15), log ~/Library/Logs/linkedin-latest.log"
