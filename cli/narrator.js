/**
 * Ghostwriter — Narrative Generator
 * Transforms code analysis into clean prose descriptions.
 */
import path from 'path';

/**
 * Generates narrated output for all analyzed files.
 */
export function narrate(analysis, projectName) {
  const narrated = {};

  for (const [filePath, info] of Object.entries(analysis)) {
    narrated[filePath] = narrateFile(info);
  }

  return {
    vibeName: 'Default',
    vibeIcon: '👻',
    header: `${projectName} — Technical Walkthrough`,
    files: narrated,
  };
}

function narrateFile(info) {
  return {
    ...info,
    narratedResponsibility: buildResponsibility(info.name, info.role, info.responsibility),
    narratedDependencies: info.dependencies.map(d =>
      `${d.source} → ${d.description}${d.names.length ? ` (${d.names.join(', ')})` : ''}`
    ),
    narratedFlow: buildFlow(info),
    narratedConnections: info.dependents.map(d => `← Used by ${path.basename(d.file)}`),
  };
}

function buildResponsibility(name, role, desc) {
  return `${name} serves as the ${role} of this system. ${desc}`;
}

function buildFlow(info) {
  const parts = [];
  if (info.isEntryPoint) parts.push('This is a primary entry point for the application.');
  if (info.dependencies.length > 0) {
    parts.push(`It depends on ${info.dependencies.length} module(s) to orchestrate its functionality.`);
  }
  if (info.functions.length > 0) {
    parts.push(`Key operations: ${info.functions.slice(0, 5).join(', ')}.`);
  }
  if (info.exports.length > 0) {
    parts.push(`Exposes ${info.exports.join(', ')} for use by other modules.`);
  }
  if (info.dependents.length > 0) {
    parts.push(`${info.dependents.length} other file(s) depend on this module.`);
  }
  if (info.classes.length > 0) {
    parts.push(`Defines classes: ${info.classes.join(', ')}.`);
  }
  return parts.join(' ');
}

export function getAvailableVibes() {
  return [{ id: 'default', name: 'Default', icon: '👻' }];
}
