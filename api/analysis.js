import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default async function handler(req, res) {
  try {
    const demoPath = path.join(__dirname, '..', '.ghostwriter', 'analysis.json');

    if (fs.existsSync(demoPath)) {
      const data = JSON.parse(await fs.promises.readFile(demoPath, 'utf-8'));
      return res.status(200).json(data);
    }

    return res.status(404).json({
      error: 'No analysis data available. Run `ghostwriter scan` locally first, then deploy with the generated .ghostwriter/ directory.',
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
