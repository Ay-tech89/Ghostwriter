/**
 * Ghostwriter — Output Formatter
 * Assembles the final JSON structure from scan + analysis + narration.
 */
import path from 'path';

/**
 * Builds the full output JSON for the Ghostwriter analysis.
 */
export function buildOutput({ tree, files, analysis, depGraph, narration, rootPath }) {
  const projectName = path.basename(rootPath);
  const fileCount = files.size || Object.keys(files).length;

  return {
    meta: {
      projectName,
      rootPath,
      scannedAt: new Date().toISOString(),
      totalFiles: fileCount,
      header: narration.header,
    },
    fileTree: tree,
    files: narration.files,
    graph: depGraph,
    stats: computeStats(analysis, depGraph),
  };
}

/**
 * Computes summary statistics for the dashboard.
 */
function computeStats(analysis, depGraph) {
  const filesByRole = {};
  const filesByExtension = {};
  let totalFunctions = 0;
  let totalClasses = 0;
  let totalImports = 0;
  let entryPoints = [];
  let criticalNodes = []; // nodes with >3 dependents

  for (const [filePath, info] of Object.entries(analysis)) {
    // Count by role
    filesByRole[info.role] = (filesByRole[info.role] || 0) + 1;

    // Count by extension
    filesByExtension[info.extension] = (filesByExtension[info.extension] || 0) + 1;

    totalFunctions += info.functions.length;
    totalClasses += info.classes.length;
    totalImports += info.dependencies.length;

    if (info.isEntryPoint) entryPoints.push(filePath);
    if (info.dependents.length > 3) criticalNodes.push({ path: filePath, dependents: info.dependents.length });
  }

  return {
    filesByRole,
    filesByExtension,
    totalFunctions,
    totalClasses,
    totalImports,
    totalEdges: depGraph.edges.length,
    entryPoints,
    criticalNodes: criticalNodes.sort((a, b) => b.dependents - a.dependents),
  };
}
