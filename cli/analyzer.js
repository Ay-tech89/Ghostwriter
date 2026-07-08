/**
 * Ghostwriter — Contextual Code Analyzer
 * Determines file responsibilities, dependency roles, narrative flow,
 * and builds a reverse-dependency graph.
 */
import path from 'path';

// File role detection based on naming conventions
const ROLE_PATTERNS = [
  { pattern: /(?:route|router)/i, role: 'Router', desc: 'Defines API routes and endpoints' },
  { pattern: /(?:controller|ctrl)/i, role: 'Controller', desc: 'Handles request/response logic' },
  { pattern: /(?:middleware|mw)/i, role: 'Middleware', desc: 'Intercepts and processes requests in the pipeline' },
  { pattern: /(?:service|svc)/i, role: 'Service', desc: 'Contains core business logic' },
  { pattern: /(?:model|schema|entity)/i, role: 'Model', desc: 'Defines data structures and database schemas' },
  { pattern: /(?:util|helper|lib)/i, role: 'Utility', desc: 'Provides reusable helper functions' },
  { pattern: /(?:config|settings|env)/i, role: 'Config', desc: 'Manages application configuration and environment' },
  { pattern: /(?:test|spec|__test__)/i, role: 'Test', desc: 'Contains test suites and assertions' },
  { pattern: /(?:component|widget)/i, role: 'Component', desc: 'A reusable UI component' },
  { pattern: /(?:hook|use[A-Z])/i, role: 'Hook', desc: 'A custom React hook for shared logic' },
  { pattern: /(?:context|provider|store)/i, role: 'State', desc: 'Manages application state' },
  { pattern: /(?:page|view|screen)/i, role: 'Page', desc: 'A top-level page or view' },
  { pattern: /(?:api|fetch|client)/i, role: 'API Client', desc: 'Handles external API communication' },
  { pattern: /(?:auth|login|session)/i, role: 'Auth', desc: 'Manages authentication and authorization' },
  { pattern: /(?:database|db|connection|pool)/i, role: 'Database', desc: 'Handles database connections and queries' },
  { pattern: /(?:socket|ws|realtime)/i, role: 'Realtime', desc: 'Manages WebSocket or real-time connections' },
  { pattern: /(?:index)/i, role: 'Entry Point', desc: 'The main entry file that wires things together' },
  { pattern: /(?:app|main|server)/i, role: 'Application Core', desc: 'The central application bootstrap' },
  { pattern: /(?:style|css|theme)/i, role: 'Styles', desc: 'Defines visual styling and themes' },
  { pattern: /(?:type|interface|dto)/i, role: 'Types', desc: 'Defines TypeScript types or interfaces' },
  { pattern: /(?:migration|seed)/i, role: 'Migration', desc: 'Manages database migrations or seed data' },
  { pattern: /(?:validator|validation)/i, role: 'Validator', desc: 'Validates data integrity and input' },
  { pattern: /(?:logger|log)/i, role: 'Logger', desc: 'Handles application logging' },
  { pattern: /(?:error|exception)/i, role: 'Error Handler', desc: 'Manages error handling and reporting' },
];

// Detect entry-point patterns in code
const ENTRY_PATTERNS = [
  /\.listen\s*\(/, /createServer/, /app\s*\(\s*\)/, /express\s*\(\s*\)/,
  /if\s+__name__\s*==\s*['"]__main__['"]/, /\.mount\s*\(/, /createApp/,
];

/**
 * Analyzes all files and produces a comprehensive analysis object.
 * @param {Map} files - Map of relativePath -> fileInfo from scanner
 * @param {Object} tree - The file tree from scanner
 * @returns {Object} - Full analysis results
 */
export function analyzeCodebase(files, tree) {
  const analysis = {};
  const depGraph = { nodes: [], edges: [] };
  const reverseDepMap = new Map(); // file -> [files that import it]

  // Build reverse dependency map
  for (const [filePath, info] of files) {
    for (const imp of info.imports) {
      const resolved = resolveImportPath(imp.source, filePath, files);
      if (resolved) {
        if (!reverseDepMap.has(resolved)) reverseDepMap.set(resolved, []);
        reverseDepMap.get(resolved).push(filePath);
      }
    }
  }

  // Analyze each file
  for (const [filePath, info] of files) {
    const role = detectRole(filePath, info);
    const isEntry = detectEntryPoint(info);
    const dependsOn = info.imports.map(imp => ({
      source: imp.source,
      names: imp.names,
      resolved: resolveImportPath(imp.source, filePath, files),
      description: describeImport(imp),
    }));

    const usedBy = (reverseDepMap.get(filePath) || []).map(dep => ({
      file: dep,
      description: `Imported by ${path.basename(dep)}`,
    }));

    analysis[filePath] = {
      name: info.name,
      path: filePath,
      extension: info.extension,
      size: info.size,
      role: role.role,
      responsibility: role.desc,
      isEntryPoint: isEntry,
      description: info.description || null,
      dependencies: dependsOn,
      dependents: usedBy,
      exports: info.exports,
      functions: info.functions,
      classes: info.classes,
      complexity: calculateComplexity(info),
    };

    // Build graph nodes
    depGraph.nodes.push({
      id: filePath,
      label: info.name,
      role: role.role,
      size: info.size,
      isEntry,
    });
  }

  // Build graph edges
  for (const [filePath, info] of files) {
    for (const imp of info.imports) {
      const resolved = resolveImportPath(imp.source, filePath, files);
      if (resolved && files.has(resolved)) {
        depGraph.edges.push({
          source: filePath,
          target: resolved,
          names: imp.names,
        });
      }
    }
  }

  return { analysis, depGraph };
}

function detectRole(filePath, info) {
  const basename = path.basename(filePath, path.extname(filePath));
  const fullPath = filePath.toLowerCase();

  for (const { pattern, role, desc } of ROLE_PATTERNS) {
    if (pattern.test(basename) || pattern.test(fullPath)) return { role, desc };
  }

  // Fallback: infer from content
  if (info.classes.length > 0 && info.functions.length === 0) {
    return { role: 'Class Module', desc: 'Defines class-based abstractions' };
  }
  if (info.functions.length > 3 && info.imports.length === 0) {
    return { role: 'Utility', desc: 'A collection of pure helper functions' };
  }
  if (info.extension === '.json') {
    return { role: 'Config', desc: 'Configuration or data file' };
  }
  if (info.extension === '.css' || info.extension === '.scss') {
    return { role: 'Styles', desc: 'Visual styling definitions' };
  }
  if (info.extension === '.md') {
    return { role: 'Documentation', desc: 'Project documentation' };
  }

  return { role: 'Module', desc: 'A general-purpose module' };
}

function detectEntryPoint(info) {
  if (info.description) {
    for (const pattern of ENTRY_PATTERNS) {
      if (pattern.test(info.description)) return true;
    }
  }
  // Check function names for typical entry points
  const entryFuncs = ['main', 'start', 'init', 'bootstrap', 'run'];
  return info.functions.some(f => entryFuncs.includes(f.toLowerCase()));
}

function resolveImportPath(source, fromFile, files) {
  // Skip external/node_modules imports
  if (!source.startsWith('.') && !source.startsWith('/')) return null;

  const dir = path.dirname(fromFile);
  let resolved = path.join(dir, source).replace(/\\/g, '/');

  // Try exact match
  if (files.has(resolved)) return resolved;

  // Try with extensions
  const exts = ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.py'];
  for (const ext of exts) {
    if (files.has(resolved + ext)) return resolved + ext;
  }

  // Try index files
  for (const ext of exts) {
    const indexPath = resolved + '/index' + ext;
    if (files.has(indexPath)) return indexPath;
  }

  return null;
}

function describeImport(imp) {
  if (imp.source.startsWith('.')) {
    return `Local module providing ${imp.names.length > 0 ? imp.names.join(', ') : 'default export'}`;
  }
  // Known package descriptions
  const knownPkgs = {
    'express': 'Web framework for HTTP routing and middleware',
    'react': 'UI component library for building interfaces',
    'react-dom': 'React renderer for the browser DOM',
    'fs': 'Node.js file system operations',
    'path': 'Node.js path manipulation utilities',
    'cors': 'Cross-Origin Resource Sharing middleware',
    'chalk': 'Terminal string styling with colors',
    'commander': 'CLI argument parsing and command definitions',
    'mongoose': 'MongoDB object modeling for Node.js',
    'axios': 'Promise-based HTTP client',
    'lodash': 'Utility library for common operations',
    'dotenv': 'Loads environment variables from .env files',
  };
  return knownPkgs[imp.source] || `External package: ${imp.source}`;
}

function calculateComplexity(info) {
  const score = info.functions.length * 2 + info.classes.length * 3 +
    info.imports.length + info.exports.length;
  if (score > 20) return 'high';
  if (score > 8) return 'medium';
  return 'low';
}

export { ROLE_PATTERNS };
