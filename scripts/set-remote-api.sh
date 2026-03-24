#!/bin/bash
# Set API URL to remote Railway backend

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$SCRIPT_DIR/.."
ENV_FILE="$PROJECT_DIR/.env"
APP_JSON="$PROJECT_DIR/app.json"

REMOTE_URL="https://creative-appreciation-development.up.railway.app/api/v1"
API_CONFIG="$PROJECT_DIR/src/api/api-config.ts"

# Update the source file that client.ts imports (always picked up by Metro)
cat > "$API_CONFIG" << EOF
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

export const API_BASE_URL = "$REMOTE_URL";
EOF

# Also update .env and app.json for consistency
cat > "$ENV_FILE" << EOF
# Development Environment - REMOTE API
# Connected to Railway staging backend

EXPO_PUBLIC_API_URL=$REMOTE_URL
EOF

if [ -f "$APP_JSON" ]; then
  sed -i '' "s|\"apiUrl\": \"[^\"]*\"|\"apiUrl\": \"$REMOTE_URL\"|g" "$APP_JSON"
fi

echo "✅ Switched to REMOTE API: $REMOTE_URL"
