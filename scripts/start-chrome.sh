#!/bin/bash

# Start Chrome with Remote Debugging enabled
# This allows Puppeteer to connect to your existing Chrome instance

echo "🚀 Starting Chrome with Remote Debugging..."
echo ""

# Check if Chrome is already running
if pgrep -x "Google Chrome" > /dev/null; then
    echo "⚠️  Chrome is already running!"
    echo ""
    echo "Closing Chrome to enable remote debugging..."

    # Close existing Chrome instances
    pkill -x "Google Chrome"
    sleep 3

    echo "✅ Chrome closed. Starting with debugging..."
    echo ""
fi

# Start Chrome with remote debugging
echo "Remote Debugging Port: 9222"
echo "Profile: Chrome-Debug (separate profile for automation)"
echo ""

/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \
  --remote-debugging-port=9222 \
  --user-data-dir="$HOME/Library/Application Support/Google/Chrome-Debug" \
  > /dev/null 2>&1 &

sleep 4

# Verify it's working
if curl -s --connect-timeout 2 http://localhost:9222/json/version > /dev/null 2>&1; then
    echo "✅ Chrome started with remote debugging enabled"
else
    echo "⚠️  Chrome started but debugging port not responding yet..."
    echo "   Wait a few seconds and try again"
fi

echo ""
echo "💡 Next steps:"
echo "   1. Log into your Slack workspace in this Chrome window"
echo "   2. In another terminal: npm run server"
echo "   3. Click the bookmarklet to extract tokens"
echo ""
echo "💡 Keep this Chrome window open while using the token extractor"
