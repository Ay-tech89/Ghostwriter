/**
 * Ghostwriter — Express API Server
 * Serves analysis data to the frontend and supports live re-scanning.
 */
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { scanDirectory } from '../cli/scanner.js';
import { analyzeCodebase } from '../cli/analyzer.js';
import { narrate } from '../cli/narrator.js';
import { buildOutput } from '../cli/output.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let cachedOutput = null;
let scanRootPath = null;

/**
 * Performs a full scan-analyze-narrate cycle.
 */
async function performScan(rootPath) {
  const projectName = path.basename(rootPath);
  const { tree, files } = await scanDirectory(rootPath);
  const { analysis, depGraph } = analyzeCodebase(files, tree);
  const narration = narrate(analysis, projectName);
  return buildOutput({ tree, files, analysis, depGraph, narration, rootPath });
}

export function startServer(rootPath, port = 3000) {
  scanRootPath = rootPath || process.cwd();
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Serve frontend build
  const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
  }

  // GET /api/analysis — returns cached or fresh analysis
  app.get('/api/analysis', async (req, res) => {
    try {
      if (!cachedOutput) {
        const cacheFile = path.join(scanRootPath, '.ghostwriter', 'analysis.json');
        if (fs.existsSync(cacheFile)) {
          cachedOutput = JSON.parse(await fs.promises.readFile(cacheFile, 'utf-8'));
        } else {
          cachedOutput = await performScan(scanRootPath);
        }
      }
      res.json(cachedOutput);
    } catch (err) {
      console.error('Analysis error:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/scan — triggers a fresh scan
  app.post('/api/scan', async (req, res) => {
    try {
      const { path: scanPath } = req.body;
      const targetPath = scanPath ? path.resolve(scanPath) : scanRootPath;
      cachedOutput = await performScan(targetPath);

      // Cache to disk
      const ghostDir = path.join(targetPath, '.ghostwriter');
      await fs.promises.mkdir(ghostDir, { recursive: true });
      await fs.promises.writeFile(
        path.join(ghostDir, 'analysis.json'),
        JSON.stringify(cachedOutput, null, 2)
      );

      res.json(cachedOutput);
    } catch (err) {
      console.error('Scan error:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // SPA fallback
  app.get('*', (req, res) => {
    const indexPath = path.join(frontendDist, 'index.html');
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(404).send(`
        <html>
          <body style="background:#0b0f19;color:#22d3ee;font-family:monospace;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;text-align:center">
            <h1>👻</h1>
            <h2>Frontend Not Built</h2>
            <p style="color:#94a3b8;max-width:400px">Run <code style="color:#a78bfa">npm run frontend:build</code> then restart the server.</p>
          </body>
        </html>
      `);
    }
  });

  app.listen(port, () => {
    console.log('');
    console.log(`  👻 Ghostwriter running at \x1b[36mhttp://localhost:${port}\x1b[0m`);
    console.log(`  📂 Scanning: ${scanRootPath}`);
    console.log('');
  });

  return app;
}

// Auto-start if run directly
if (process.argv[1] && process.argv[1].endsWith('server/index.js') || process.argv[1]?.endsWith('server\\index.js')) {
  const rootPath = process.argv[2] || process.cwd();
  const port = parseInt(process.argv[3] || '3000');
  startServer(rootPath, port);
}
