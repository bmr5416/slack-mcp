import express from 'express';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = 3456;

let extractionProcess = null;

// Middleware
app.use(express.json());
app.use(express.static(join(__dirname, '..', 'public')));

// CORS for local development
app.use((_req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'running', message: 'Slack Token Server is active' });
});

// Trigger automated extraction
app.post('/api/extract', (_req, res) => {
  if (extractionProcess) {
    return res.json({
      success: false,
      message: 'Extraction already in progress'
    });
  }

  console.log('🚀 Starting automated token extraction...');

  const scriptPath = join(__dirname, 'extract-tokens.js');
  extractionProcess = spawn('node', [scriptPath], {
    stdio: 'inherit',
    cwd: join(__dirname, '..')
  });

  extractionProcess.on('exit', (code) => {
    console.log(`Extraction process exited with code ${code}`);
    extractionProcess = null;
  });

  res.json({
    success: true,
    message: 'Automated extraction started - check terminal for progress'
  });
});

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════╗
║     🔐 Slack Token Extractor Server           ║
╠════════════════════════════════════════════════╣
║  Status: Running                               ║
║  Port: ${PORT}                                    ║
║  Endpoint: http://localhost:${PORT}/api/extract   ║
╚════════════════════════════════════════════════╝

📌 Next steps:
   1. Make sure Chrome is running: npm run chrome
   2. Click the bookmarklet
   3. Tokens saved to .env file

Press Ctrl+C to stop the server
`);
});
