# ⚡ Quick Start Guide

Extract Slack MCP tokens in 3 simple steps.

## 🚀 One-Time Setup

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Configure Workspace

Edit `config/credentials.json`:

```json
{
  "slack": {
    "workspaceUrl": "https://your-workspace.slack.com",
    "email": "your-email@example.com",
    "password": "not-required",
    "chromeProfile": "Default"
  }
}
```

**Note**: Only `workspaceUrl` is required. Email/password are not used.

### Step 3: Set Up Bookmarklet

1. Open the bookmarklet page:
   ```bash
   open public/bookmarklet.html
   ```

2. **Drag** the green "🤖 Extract Slack Tokens" button to your Chrome bookmarks bar

---

## 🎯 Daily Usage

Every time you want to extract tokens:

### Terminal 1: Start Chrome

```bash
npm run chrome
```

This will:
- Close any existing Chrome windows
- Start Chrome with remote debugging enabled
- Wait for you to use it

**Keep this terminal open!**

### Terminal 2: Start Server

```bash
npm run server
```

You should see:
```
╔════════════════════════════════════════════════╗
║     🔐 Slack Token Extractor Server           ║
╠════════════════════════════════════════════════╣
║  Status: Running                               ║
║  Port: 3456                                    ║
║  Endpoint: http://localhost:3456/api/extract   ║
╚════════════════════════════════════════════════╝
```

**Keep this terminal open too!**

### Click the Bookmarklet

1. Click the "🤖 Extract Slack Tokens" button in your bookmarks
2. Chrome will open a new tab to your Slack workspace
3. Script automatically clicks "Sign in with Google"
4. If first time: Log in with your Google account
5. If already logged in: Automatic redirect
6. Tokens extracted and saved to `.env` ✅

---

## 📁 Check Your Tokens

View your extracted tokens:

```bash
cat .env
```

You'll see:
```bash
SLACK_MCP_XOXC_TOKEN=xoxc-...
SLACK_MCP_XOXD_TOKEN=xoxd-...
SLACK_TEAM_ID=T...
SLACK_TOKENS_UPDATED=2025-01-20T...
```

**✨ Bonus**: The script also automatically updates your Claude Desktop config file!

Your `~/Library/Application Support/Claude/claude_desktop_config.json` is updated with the new tokens, so you can immediately use the Slack MCP server in Claude Desktop.

---

## 🆘 Troubleshooting

### Error: "Could not connect to Chrome"

Make sure Chrome is running:
```bash
npm run chrome
```

### Error: "Extraction already in progress"

Wait for current extraction to finish, or restart the server:
```bash
# Stop server (Ctrl+C)
npm run server
```

### Bookmarklet does nothing

1. Check both terminals are still running
2. Look for errors in the server terminal
3. Try running directly: `npm run extract`

### Chrome won't start

Close all Chrome windows first:
```bash
pkill -x "Google Chrome"
npm run chrome
```

---

## 🔄 Full Workflow Example

```bash
# Terminal 1
npm run chrome
# Chrome starts with debugging enabled

# Terminal 2
npm run server
# Server starts on port 3456

# Browser
# Click bookmarklet → Slack opens → Tokens extracted → Saved to .env

# Check tokens
cat .env
```

---

## 💡 Tips

- **First login**: Chrome-Debug profile is fresh, so log in to Google/Slack once
- **After first login**: Tokens extract automatically, no login needed
- **Keep Chrome open**: Tokens stay valid while Chrome is running
- **Close Chrome**: Invalidates tokens (good for security)

---

For detailed documentation, see [README.md](./README.md)
