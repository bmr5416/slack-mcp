import puppeteer from 'puppeteer';
import { writeFile, mkdir, readFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { homedir } from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const CONFIG_PATH = join(__dirname, '..', 'config', 'credentials.json');
const OUTPUT_DIR = join(__dirname, '..', 'output');

/**
 * Load Slack credentials from config file
 */
async function loadCredentials() {
  try {
    const data = await readFile(CONFIG_PATH, 'utf-8');
    const config = JSON.parse(data);
    return config.slack;
  } catch (error) {
    console.error('❌ Could not load credentials from config/credentials.json');
    console.error('   Please copy credentials.example.json and fill in your details.');
    throw error;
  }
}

/**
 * Extract Slack tokens using Chrome DevTools Protocol
 */
async function extractTokens() {
  console.log('🚀 Starting Slack Token Extractor...\n');

  let browser;
  let credentials;

  try {
    // Load credentials
    console.log('📋 Loading credentials...');
    credentials = await loadCredentials();

    console.log('🌐 Connecting to existing Chrome browser...');

    // Connect to existing Chrome instance
    browser = await puppeteer.connect({
      browserURL: 'http://localhost:9222',
      defaultViewport: null // Use browser's viewport
    });
    console.log('   ✅ Connected to existing Chrome');

    // Open new tab
    const page = await browser.newPage();

    // Navigate to Slack workspace
    console.log(`🔗 Opening ${credentials.workspaceUrl} in new tab...`);
    await page.goto(credentials.workspaceUrl, { waitUntil: 'networkidle2' });

    // Wait for page to load
    console.log('⏳ Waiting for page to load...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Check if already logged in
    let currentUrl = page.url();
    if (currentUrl.includes('/client/')) {
      console.log('✅ Already logged in!\n');
    } else {
      // Look for "Sign in with Google" button
      console.log('🔍 Looking for "Sign in with Google" button...');
      try {
        // Try multiple selectors for the Google SSO button
        await page.waitForSelector('a[href*="google"]', { timeout: 5000 });

        // Find and click the Google SSO button
        const clicked = await page.evaluate(() => {
          // Look for link containing "google"
          const links = Array.from(document.querySelectorAll('a'));
          const googleLink = links.find(link =>
            link.href.includes('google') ||
            link.textContent.toLowerCase().includes('google')
          );

          if (googleLink) {
            googleLink.click();
            return true;
          }
          return false;
        });

        if (clicked) {
          console.log('✅ Clicked "Sign in with Google" button');

          // Wait for navigation to Google
          await new Promise(resolve => setTimeout(resolve, 3000));

          console.log('🔐 Google login page should open');
          console.log('   If already logged into Google, should redirect automatically');
          console.log('   Otherwise, please log in and the script will continue...\n');

          // Wait for redirect back to Slack
          console.log('⏳ Waiting for Slack workspace to load...');
          await page.waitForFunction(
            () => window.location.href.includes('/client/'),
            { timeout: 60000 }
          );

          console.log('✅ Successfully logged in!\n');
        }
      } catch (error) {
        console.log('⚠️  Could not find Google sign-in button automatically');
        console.log('   Please log in manually in the browser tab');
        console.log('   Once logged in and you see your workspace, press ENTER here...\n');

        // Wait for user to press ENTER
        process.stdin.setRawMode(false);
        process.stdin.resume();
        await new Promise(resolve => {
          process.stdin.once('data', () => {
            process.stdin.pause();
            resolve();
          });
        });
      }
    }

    console.log('🔍 Extracting tokens...\n');

    // Method 1: Try to extract xoxc token from localStorage
    let xoxcToken = null;
    try {
      xoxcToken = await page.evaluate(() => {
        try {
          const localConfig = JSON.parse(localStorage.localConfig_v2);
          const pathMatch = window.location.pathname.match(/^\/client\/([A-Z0-9]+)/);

          if (!pathMatch) {
            // Try to find any team token
            const teams = localConfig.teams;
            const teamIds = Object.keys(teams);
            if (teamIds.length > 0) {
              return teams[teamIds[0]].token;
            }
            return null;
          }

          const teamId = pathMatch[1];
          return localConfig.teams[teamId]?.token || null;
        } catch (e) {
          return null;
        }
      });

      if (xoxcToken) {
        console.log('✅ XOXC Token extracted:', xoxcToken.substring(0, 20) + '...');
      } else {
        console.log('⚠️  Could not extract XOXC token from localStorage');
      }
    } catch (error) {
      console.log('⚠️  Error extracting XOXC token:', error.message);
    }

    // Method 2: Extract xoxd token from cookies using CDP (bypasses HttpOnly)
    let xoxdToken = null;
    try {
      const client = await page.createCDPSession();
      const cookies = await client.send('Network.getAllCookies');

      const dCookie = cookies.cookies.find(cookie =>
        cookie.name === 'd' && cookie.domain.includes('slack.com')
      );

      if (dCookie) {
        xoxdToken = dCookie.value;
        console.log('✅ XOXD Token extracted:', xoxdToken.substring(0, 20) + '...');
      } else {
        console.log('⚠️  Could not find "d" cookie');
      }
    } catch (error) {
      console.log('⚠️  Error extracting XOXD token:', error.message);
    }

    // Validate tokens
    if (!xoxcToken || !xoxdToken) {
      throw new Error('Failed to extract one or both tokens');
    }

    // Get workspace ID
    const finalUrl = page.url();
    const workspaceMatch = finalUrl.match(/\/client\/([A-Z0-9]+)/);
    const workspace = workspaceMatch ? workspaceMatch[1] : 'Unknown';

    // Save tokens to .env file
    await saveTokens(xoxcToken, xoxdToken, workspace);

    // Update Claude Desktop config
    await updateClaudeConfig(xoxcToken, xoxdToken);

    console.log('\n✅ SUCCESS! Tokens saved and updated');
    console.log('   📄 .env file updated');
    console.log('   ⚙️  Claude Desktop config updated');
    console.log('🌐 Chrome tab will remain open - tokens stay valid');
    console.log('💡 You can close this terminal or press Ctrl+C\n');

    // Disconnect from browser (don't close it)
    if (browser) {
      await browser.disconnect();
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);

    // Provide helpful instructions for common errors
    if (error.message.includes('connect') ||
        error.message.includes('ECONNREFUSED') ||
        error.message.includes('fetch failed') ||
        error.message.includes('webSocket')) {
      console.error('\n💡 Chrome is not running with remote debugging enabled.');
      console.error('');
      console.error('   To fix this:');
      console.error('   1. In a separate terminal, run: npm run chrome');
      console.error('   2. Keep that Chrome window open');
      console.error('   3. Click the bookmarklet again');
      console.error('');
    }

    if (browser) {
      await browser.disconnect();
    }
    process.exit(1);
  }
}

/**
 * Save tokens to .env file
 */
async function saveTokens(xoxc, xoxd, workspace) {
  const envPath = join(__dirname, '..', '.env');

  // Read existing .env if it exists
  let existingEnv = '';
  if (existsSync(envPath)) {
    existingEnv = await readFile(envPath, 'utf-8');
  }

  // Parse existing env vars
  const envVars = {};
  existingEnv.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      if (key) {
        envVars[key.trim()] = valueParts.join('=').trim();
      }
    }
  });

  // Update with new tokens
  envVars['SLACK_MCP_XOXC_TOKEN'] = xoxc;
  envVars['SLACK_MCP_XOXD_TOKEN'] = xoxd;
  envVars['SLACK_TEAM_ID'] = workspace;
  envVars['SLACK_TOKENS_UPDATED'] = new Date().toISOString();

  // Build new .env content
  const newEnvContent = `# Slack MCP Tokens
# Generated: ${new Date().toLocaleString()}
# Workspace: ${workspace}

SLACK_MCP_XOXC_TOKEN=${envVars['SLACK_MCP_XOXC_TOKEN']}
SLACK_MCP_XOXD_TOKEN=${envVars['SLACK_MCP_XOXD_TOKEN']}
SLACK_TEAM_ID=${envVars['SLACK_TEAM_ID']}
SLACK_TOKENS_UPDATED=${envVars['SLACK_TOKENS_UPDATED']}
`;

  await writeFile(envPath, newEnvContent, 'utf-8');
  console.log(`💾 Tokens saved to: .env`);
}

/**
 * Update Claude Desktop config with new tokens
 */
async function updateClaudeConfig(xoxc, xoxd) {
  const claudeConfigPath = join(
    homedir(),
    'Library',
    'Application Support',
    'Claude',
    'claude_desktop_config.json'
  );

  try {
    // Read existing config
    const configData = await readFile(claudeConfigPath, 'utf-8');
    const config = JSON.parse(configData);

    // Update slack MCP server tokens
    if (config.mcpServers && config.mcpServers.slack && config.mcpServers.slack.env) {
      config.mcpServers.slack.env.SLACK_MCP_XOXC_TOKEN = xoxc;
      config.mcpServers.slack.env.SLACK_MCP_XOXD_TOKEN = xoxd;

      // Write back to file with pretty formatting
      await writeFile(claudeConfigPath, JSON.stringify(config, null, 2), 'utf-8');
      console.log(`💾 Claude Desktop config updated`);
    } else {
      console.log(`⚠️  Slack MCP server not found in Claude config - skipping update`);
    }
  } catch (error) {
    console.log(`⚠️  Could not update Claude Desktop config: ${error.message}`);
    console.log(`   Tokens are still saved to .env file`);
  }
}

// Run the extraction
extractTokens();
