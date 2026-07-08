#!/usr/bin/env node
/**
 * Ghostwriter CLI — AI-Powered Codebase Narrator
 * Usage: ghostwriter scan [path] --output [file] --serve
 */
import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import path from 'path';
import fs from 'fs';
import { scanDirectory } from './scanner.js';
import { analyzeCodebase } from './analyzer.js';
import { narrate } from './narrator.js';
import { buildOutput } from './output.js';

const program = new Command();

program
  .name('ghostwriter')
  .description(chalk.hex('#22d3ee')('👻 Ghostwriter') + ' — AI-Powered Codebase Narrator')
  .version('1.0.0');

program
  .command('scan')
  .description('Scan a directory and generate a narrative walkthrough')
  .argument('[path]', 'Path to scan', '.')
  .option('-o, --output <file>', 'Write JSON output to a file')
  .option('-s, --serve', 'Start the web UI after scanning')
  .option('-p, --port <number>', 'Port for the web UI', '3000')
  .action(async (scanPath, options) => {
    const absolutePath = path.resolve(scanPath);
    const projectName = path.basename(absolutePath);

    console.log('');
    console.log(chalk.hex('#22d3ee').bold('  👻 G H O S T W R I T E R'));
    console.log(chalk.gray('  ─────────────────────────────'));
    console.log(chalk.gray(`  Scanning: ${chalk.white(absolutePath)}`));
    console.log('');

    // Phase 1: Scan
    const spinner1 = ora({ text: 'Mapping the codebase...', color: 'cyan' }).start();
    let scanResult;
    try {
      scanResult = await scanDirectory(absolutePath);
      const fileCount = scanResult.files.size;
      spinner1.succeed(chalk.green(`Mapped ${fileCount} file(s)`));
    } catch (err) {
      spinner1.fail(chalk.red(`Scan failed: ${err.message}`));
      process.exit(1);
    }

    // Phase 2: Analyze
    const spinner2 = ora({ text: 'Analyzing code patterns...', color: 'magenta' }).start();
    let analysisResult;
    try {
      analysisResult = analyzeCodebase(scanResult.files, scanResult.tree);
      const roles = new Set(Object.values(analysisResult.analysis).map(a => a.role));
      spinner2.succeed(chalk.green(`Identified ${roles.size} role(s), ${analysisResult.depGraph.edges.length} connection(s)`));
    } catch (err) {
      spinner2.fail(chalk.red(`Analysis failed: ${err.message}`));
      process.exit(1);
    }

    // Phase 3: Narrate
    const spinner3 = ora({ text: 'Writing narrative...', color: 'yellow' }).start();
    let narration;
    try {
      narration = narrate(analysisResult.analysis, projectName);
      spinner3.succeed(chalk.green('Narrative generated'));
    } catch (err) {
      spinner3.fail(chalk.red(`Narration failed: ${err.message}`));
      process.exit(1);
    }

    // Phase 4: Build output
    const output = buildOutput({
      tree: scanResult.tree,
      files: scanResult.files,
      analysis: analysisResult.analysis,
      depGraph: analysisResult.depGraph,
      narration,
      rootPath: absolutePath,
    });

    // Save to file if requested
    if (options.output) {
      const outPath = path.resolve(options.output);
      await fs.promises.writeFile(outPath, JSON.stringify(output, null, 2));
      console.log(chalk.gray(`  📄 Output saved to ${chalk.white(outPath)}`));
    }

    // Always save to .ghostwriter/analysis.json for the UI
    const ghostDir = path.join(absolutePath, '.ghostwriter');
    await fs.promises.mkdir(ghostDir, { recursive: true });
    await fs.promises.writeFile(
      path.join(ghostDir, 'analysis.json'),
      JSON.stringify(output, null, 2)
    );
    console.log(chalk.gray(`  📁 Analysis cached in ${chalk.white('.ghostwriter/analysis.json')}`));

    // Print summary
    console.log('');
    console.log(chalk.hex('#22d3ee').bold('  ── Summary ──'));
    console.log(chalk.gray(`  Files:       ${chalk.white(output.meta.totalFiles)}`));
    console.log(chalk.gray(`  Functions:   ${chalk.white(output.stats.totalFunctions)}`));
    console.log(chalk.gray(`  Classes:     ${chalk.white(output.stats.totalClasses)}`));
    console.log(chalk.gray(`  Connections: ${chalk.white(output.stats.totalEdges)}`));
    if (output.stats.entryPoints.length > 0) {
      console.log(chalk.gray(`  Entry Points: ${chalk.hex('#22d3ee')(output.stats.entryPoints.map(e => path.basename(e)).join(', '))}`));
    }
    console.log('');

    // Start server if requested
    if (options.serve) {
      console.log(chalk.gray('  Starting web UI...'));
      const { startServer } = await import('../server/index.js');
      startServer(absolutePath, parseInt(options.port));
    }
  });

program.parse();
