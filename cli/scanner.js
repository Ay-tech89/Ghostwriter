/**
 * Ghostwriter — Codebase Scanner
 * Recursively reads directories, builds file trees, extracts code metadata.
 * Uses non-blocking streams for large files.
 */
import fs from 'fs';
import path from 'path';
import { createInterface } from 'readline';

const IGNORE_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '__pycache__',
  '.venv', 'venv', 'env', '.idea', '.vscode', '.cache',
  'coverage', '.turbo', '.parcel-cache', 'out', 'vendor', 'target',
]);

const IGNORE_FILES = new Set([
  'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', '.DS_Store', 'Thumbs.db',
]);

const CODE_EXTENSIONS = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs',
  '.py', '.go', '.rs', '.java', '.rb', '.php', '.cs', '.cpp', '.c', '.h',
  '.vue', '.svelte', '.astro',
  '.json', '.yaml', '.yml', '.toml', '.md',
  '.css', '.scss', '.less', '.html',
  '.sql', '.graphql', '.sh',
]);

const STREAM_THRESHOLD = 512 * 1024;

export async function scanDirectory(rootPath) {
  const absoluteRoot = path.resolve(rootPath);
  const tree = await buildTree(absoluteRoot, absoluteRoot);
  const files = new Map();
  flattenTree(tree, files);
  await extractAllMetadata(files, absoluteRoot);
  return { tree, files };
}

async function buildTree(dirPath, rootPath) {
  const name = path.basename(dirPath);
  const relativePath = path.relative(rootPath, dirPath) || '.';
  let entries;
  try {
    entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
  } catch {
    return { name, path: relativePath, type: 'dir', children: [] };
  }

  entries.sort((a, b) => {
    if (a.isDirectory() && !b.isDirectory()) return -1;
    if (!a.isDirectory() && b.isDirectory()) return 1;
    return a.name.localeCompare(b.name);
  });

  const children = [];
  for (const entry of entries) {
    if (IGNORE_DIRS.has(entry.name) && entry.isDirectory()) continue;
    if (IGNORE_FILES.has(entry.name)) continue;
    if (entry.name.startsWith('.') && entry.isDirectory()) continue;

    const entryPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      const subtree = await buildTree(entryPath, rootPath);
      if (subtree.children && subtree.children.length > 0) children.push(subtree);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!CODE_EXTENSIONS.has(ext) && ext !== '') continue;
      try {
        const stats = await fs.promises.stat(entryPath);
        children.push({ name: entry.name, path: path.relative(rootPath, entryPath), type: 'file', extension: ext, size: stats.size });
      } catch { /* skip */ }
    }
  }

  return { name, path: relativePath, type: 'dir', children, fileCount: countFiles(children) };
}

function countFiles(children) {
  let c = 0;
  for (const ch of children) {
    if (ch.type === 'file') c++; else if (ch.children) c += countFiles(ch.children);
  }
  return c;
}

function flattenTree(node, map) {
  if (node.type === 'file') {
    map.set(node.path, { ...node, imports: [], exports: [], functions: [], classes: [] });
  } else if (node.children) {
    for (const child of node.children) flattenTree(child, map);
  }
}

async function extractAllMetadata(files, rootPath) {
  const analyzable = ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.py', '.vue', '.svelte'];
  const promises = [];
  for (const [relPath, info] of files) {
    if (analyzable.includes(info.extension)) {
      promises.push(extractFileMetadata(path.join(rootPath, relPath), info));
    }
  }
  await Promise.all(promises);
}

async function extractFileMetadata(absPath, fileInfo) {
  try {
    const stats = await fs.promises.stat(absPath);
    if (stats.size > STREAM_THRESHOLD) {
      await extractMetadataStream(absPath, fileInfo);
    } else {
      const content = await fs.promises.readFile(absPath, 'utf-8');
      extractMetadataFromContent(content, fileInfo);
    }
  } catch { /* skip */ }
}

function extractMetadataStream(absPath, fileInfo) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: fs.createReadStream(absPath, { encoding: 'utf-8' }), crlfDelay: Infinity });
    rl.on('line', (line) => parseLine(line, fileInfo));
    rl.on('close', resolve);
    rl.on('error', resolve);
  });
}

function extractMetadataFromContent(content, fileInfo) {
  for (const line of content.split('\n')) parseLine(line, fileInfo);
  const commentMatch = content.match(/^\/\*\*[\s\S]*?\*\//m) || content.match(/^"""[\s\S]*?"""/m);
  if (commentMatch) {
    fileInfo.description = commentMatch[0].replace(/^\/\*\*|\*\/$/g, '').replace(/^\s*\*\s?/gm, '').replace(/^"""|"""$/g, '').trim().slice(0, 300);
  }
}

function parseLine(line, fi) {
  const t = line.trim();
  // JS imports
  const jsi = t.match(/^import\s+(?:(?:\{([^}]+)\}|(\w+))\s+from\s+)?['"]([^'"]+)['"]/);
  if (jsi) { fi.imports.push({ source: jsi[3], names: jsi[1] ? jsi[1].split(',').map(s => s.trim().split(/\s+as\s+/)[0]) : jsi[2] ? [jsi[2]] : [] }); return; }
  // require
  const req = t.match(/(?:const|let|var)\s+(?:\{([^}]+)\}|(\w+))\s*=\s*require\(['"]([^'"]+)['"]\)/);
  if (req) { fi.imports.push({ source: req[3], names: req[1] ? req[1].split(',').map(s => s.trim()) : req[2] ? [req[2]] : [] }); return; }
  // Python from...import
  const pyf = t.match(/^from\s+([\w.]+)\s+import\s+(.+)/);
  if (pyf) { fi.imports.push({ source: pyf[1], names: pyf[2].split(',').map(s => s.trim().split(/\s+as\s+/)[0]) }); return; }
  // Python import
  const pyi = t.match(/^import\s+([\w.]+)(?:\s+as\s+\w+)?$/);
  if (pyi) { fi.imports.push({ source: pyi[1], names: [pyi[1]] }); return; }
  // Exports
  const exp = t.match(/^export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|let|var)\s+(\w+)/);
  if (exp) { fi.exports.push(exp[1]); return; }
  if (t.match(/^module\.exports/)) { fi.exports.push('module.exports'); return; }
  // Functions
  const fn = t.match(/^(?:export\s+)?(?:async\s+)?function\s+(\w+)/);
  if (fn) { fi.functions.push(fn[1]); return; }
  const af = t.match(/^(?:export\s+)?(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?\(/);
  if (af) { fi.functions.push(af[1]); return; }
  const pyFunc = t.match(/^(?:async\s+)?def\s+(\w+)/);
  if (pyFunc) { fi.functions.push(pyFunc[1]); return; }
  // Classes
  const cls = t.match(/^(?:export\s+)?(?:default\s+)?class\s+(\w+)/);
  if (cls) { fi.classes.push(cls[1]); return; }
  const pyCls = t.match(/^class\s+(\w+)/);
  if (pyCls) { fi.classes.push(pyCls[1]); }
}

export { IGNORE_DIRS, CODE_EXTENSIONS };
