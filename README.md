# 🔐 Slack Token Extractor

Automated tool to extract Slack MCP tokens (`xoxc` and `xoxd`) using Chrome DevTools Protocol. Tokens are automatically saved to `.env` for easy use with MCP servers.

## 🎯 Features

- **One-click extraction** via bookmarklet
- **Automatic Google SSO login** detection and handling
- **Chrome DevTools Protocol** for HttpOnly cookie access
- **Saves to .env** (git-ignored automatically)
- **Browser stays open** so tokens remain valid

## 📋 Prerequisites

- Node.js (v16 or higher)
- Google Chrome
- Slack workspace with Google SSO

## 🚀 Quick Start

See [QUICKSTART.md](./QUICKSTART.md) for step-by-step instructions.

### TL;DR

```bash
# Terminal 1: Start Chrome with debugging
npm run chrome

# Terminal 2: Start server
npm run server

# Browser: Open bookmarklet page, drag button to bookmarks
open public/bookmarklet.html

# Click bookmarklet anytime to extract tokens
```

## 📂 Project Structure

```
slack-mcp/
├── config/
│   ├── credentials.json           # Workspace URL (gitignored)
│   └── credentials.example.json   # Template
├── public/
│   └── bookmarklet.html           # Bookmarklet setup page
├── scripts/
│   ├── extract-tokens.js          # Main extraction script
│   ├── start-chrome.sh            # Chrome launcher with debugging
│   └── token-server.js            # HTTP server for bookmarklet
├── .env                           # Tokens stored here (gitignored)
├── .env.example                   # Template
├── .gitignore                     # Protects sensitive files
├── package.json                   # Dependencies
├── QUICKSTART.md                  # Step-by-step guide
└── README.md                      # This file
```

## 🔒 Security

### Git-Ignored Files

- `.env` - Your extracted tokens
- `config/credentials.json` - Workspace configuration
- `Chrome-Debug/` - Chrome profile data

### Best Practices

1. Never commit `.env` or `credentials.json`
2. Tokens are valid while Chrome is running
3. Close Chrome to invalidate tokens
4. Rotate tokens regularly

## 📖 How It Works

### The Challenge

Slack's `d` cookie (xoxd token) is **HttpOnly**, meaning JavaScript cannot access it. Traditional bookmarklets fail.

### The Solution

1. **Chrome DevTools Protocol** - Launch Chrome with `--remote-debugging-port=9222`
2. **Puppeteer Connection** - Connect to running Chrome instance
3. **CDP Session** - Use `Network.getAllCookies` to bypass HttpOnly restriction
4. **Automated Flow**:
   - Opens Slack in new tab
   - Detects and clicks "Sign in with Google"
   - Waits for Google redirect (auto-login if already signed in)
   - Extracts both tokens via CDP
   - Saves to `.env`

## 📝 Output Format

`.env` file contains:

```bash
SLACK_MCP_XOXC_TOKEN=xoxc-...
SLACK_MCP_XOXD_TOKEN=xoxd-...
SLACK_TEAM_ID=T12345
SLACK_TOKENS_UPDATED=2025-01-20T...
```

**Bonus**: The script also automatically updates your Claude Desktop config file at:
```
~/Library/Application Support/Claude/claude_desktop_config.json
```

The tokens in the `slack` MCP server configuration are updated automatically!

## 🔧 Configuration

### Workspace Setup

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

**Note**: Email/password fields exist but are not used. Google SSO login is handled automatically in the browser.

## 🐛 Troubleshooting

### Error: "Could not connect to Chrome"

Chrome must be running with debugging enabled:

```bash
npm run chrome
```

### Error: "Extraction already in progress"

Another extraction is running. Wait for it to complete or restart the server.

### Tokens not appearing in .env

1. Check terminal for errors
2. Verify Chrome debugging is running: `curl http://localhost:9222/json/version`
3. Make sure you completed Google login

### "Sign in with Google" not found

The script will wait for manual login. Just log in to Slack in the browser tab and it will continue automatically.

## 📦 Scripts

- `npm run chrome` - Start Chrome with remote debugging
- `npm run server` - Start HTTP server for bookmarklet
- `npm run extract` - Run extraction directly (no bookmarklet needed)

## 🤝 Usage with MCP

After extraction, tokens are in `.env`. Use them with Slack MCP server:

```json
{
  "mcpServers": {
    "slack": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-slack"],
      "env": {
        "SLACK_BOT_TOKEN": "<your-xoxc-token>",
        "SLACK_TEAM_ID": "<your-team-id>"
      }
    }
  }
}
```

Or source the `.env` file directly.

## ⚠️ Disclaimer

This tool is for personal use with your own Slack workspaces. Tokens are sensitive credentials:

- Keep tokens secure
- Don't share tokens
- Rotate tokens if compromised
- Use only for authorized purposes

## 📄 License

MIT License - Use at your own risk

---

**Built for automated Slack MCP workflows**
