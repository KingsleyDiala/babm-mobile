#!/bin/bash
# Auto-detect local IP and update configuration files

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$SCRIPT_DIR/.."
ENV_FILE="$PROJECT_DIR/.env"
APP_JSON="$PROJECT_DIR/app.json"
API_CONFIG="$PROJECT_DIR/src/api/api-config.ts"

# Get current local IP address
get_local_ip() {
  # Try en0 first (Wi-Fi on Mac), then en1, then fallback
  local ip=$(ipconfig getifaddr en0 2>/dev/null)
  if [ -z "$ip" ]; then
    ip=$(ipconfig getifaddr en1 2>/dev/null)
  fi
  if [ -z "$ip" ]; then
    ip=$(ifconfig | grep 'inet ' | grep -v '127.0.0.1' | head -1 | awk '{print $2}')
  fi
  echo "$ip"
}

CURRENT_IP=$(get_local_ip)

if [ -z "$CURRENT_IP" ]; then
  echo "⚠️  Could not detect local IP address. Using localhost."
  CURRENT_IP="localhost"
fi

LOCAL_URL="http://$CURRENT_IP:8000/api/v1"

# Update the source file that client.ts imports (always picked up by Metro)
cat > "$API_CONFIG" << 'TSEOF'
/**
 * API Configuration
 *
 * This file is modified by scripts to switch between local and remote APIs:
 * - scripts/set-remote-api.sh → sets REMOTE Railway URL
 * - scripts/update-ip.sh → sets LOCAL IP URL
 *
 * Using a source file instead of env vars avoids Metro/Babel caching issues
 * where EXPO_PUBLIC_API_URL gets stale after switching environments.
 */

TSEOF
echo "export const API_BASE_URL = \"$LOCAL_URL\";" >> "$API_CONFIG"

# Also update .env and app.json for consistency
cat > "$ENV_FILE" << EOF
# Development Environment
# Your local IP: $CURRENT_IP

EXPO_PUBLIC_API_URL=$LOCAL_URL
EOF

if [ -f "$APP_JSON" ]; then
  sed -i '' "s|\"apiUrl\": \"[^\"]*\"|\"apiUrl\": \"$LOCAL_URL\"|g" "$APP_JSON"
fi

echo "✅ Updated to LOCAL API: $LOCAL_URL"
