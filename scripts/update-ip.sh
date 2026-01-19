#!/bin/bash
# Auto-detect local IP and update configuration files

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$SCRIPT_DIR/.."
ENV_FILE="$PROJECT_DIR/.env"
APP_JSON="$PROJECT_DIR/app.json"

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

# Update .env file
cat > "$ENV_FILE" << EOF
# Development Environment
# Your local IP: $CURRENT_IP
# If this IP changes, update it here and restart the app

EXPO_PUBLIC_API_URL=http://$CURRENT_IP:8000/api/v1
EOF

# Update app.json (the apiUrl in extra section)
# This is the primary source - it takes priority over .env
if [ -f "$APP_JSON" ]; then
  # Use sed to replace the apiUrl value in app.json
  # Matches: "apiUrl": "http://anything:8000/api/v1"
  sed -i '' "s|\"apiUrl\": \"http://[^\"]*:8000/api/v1\"|\"apiUrl\": \"http://$CURRENT_IP:8000/api/v1\"|g" "$APP_JSON"
  echo "✅ Updated app.json and .env with IP: $CURRENT_IP"
else
  echo "✅ Updated .env with IP: $CURRENT_IP"
  echo "⚠️  app.json not found - only .env was updated"
fi
