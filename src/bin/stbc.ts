#!/usr/bin/env node

import * as fs from "fs";
import * as path from "path";

// Spinner animation frames
const spinnerFrames: string[] = [
  "⠋",
  "⠙",
  "⠹",
  "⠸",
  "⠼",
  "⠴",
  "⠦",
  "⠧",
  "⠇",
  "⠏",
];
let spinnerIndex: number = 0;
let spinnerInterval: NodeJS.Timeout | null = null;

// Function to start the spinner
function startSpinner(message: string): void {
  process.stdout.write("\x1B[?25l"); // Hide cursor
  spinnerInterval = setInterval(() => {
    process.stdout.write(`\r${spinnerFrames[spinnerIndex]} ${message}`);
    spinnerIndex = (spinnerIndex + 1) % spinnerFrames.length;
  }, 80);
}

// Function to stop the spinner
function stopSpinner(): void {
  if (spinnerInterval) {
    clearInterval(spinnerInterval);
    spinnerInterval = null;
    process.stdout.write("\r\x1B[K"); // Clear the line
    process.stdout.write("\x1B[?25h"); // Show cursor
  }
}

// Function to show help
function showHelp(): void {
  console.log(`
Simple TypeScript Build Cleanup (stbc)

Clean up compiled JavaScript and TypeScript declaration files when 
corresponding TypeScript source files exist.

Usage:
  stbc [options]

Options:
  -d <directory>    Specify a directory to clean (default: current directory)
  --dry-run         Preview what would be deleted without actually deleting
  --help            Show this help message
  --version         Show version number

Examples:
  stbc                    # Clean current directory
  stbc -d ./src          # Clean the src directory
  stbc -d /path/to/app   # Clean specific path
  stbc --dry-run         # Preview what would be deleted

Ignored directories:
  - node_modules/
  - cdk.out/
  - dist/

What it does:
  - Removes .js and .jsx files when a corresponding .ts or .tsx file exists
  - Removes .d.ts files when a corresponding .ts or .tsx file exists
  - Recursively processes all subdirectories
    `);
  process.exit(0);
}

// Function to show version
function showVersion(): void {
  const packageJson = require("../../package.json");
  console.log(`v${packageJson.version}`);
  process.exit(0);
}

// Parse command line arguments
const args: string[] = process.argv.slice(2);
let targetDir: string = process.cwd();
let isDryRun: boolean = false;

// Check for --help flag
if (args.includes("--help")) {
  showHelp();
}

// Check for --version flag
if (args.includes("--version")) {
  showVersion();
}

// Check for --dry-run flag
if (args.includes("--dry-run")) {
  isDryRun = true;
}

// Check for -d flag
const dFlagIndex: number = args.indexOf("-d");
if (dFlagIndex !== -1) {
  if (dFlagIndex + 1 >= args.length) {
    console.error("Error: -d flag requires a directory path");
    console.log('Run "stbc --help" for usage information');
    process.exit(1);
  }
  targetDir = path.resolve(args[dFlagIndex + 1]);
}

// Check if the provided path exists and is a directory
if (!fs.existsSync(targetDir)) {
  console.error(`Error: '${targetDir}' does not exist`);
  process.exit(1);
}

if (!fs.statSync(targetDir).isDirectory()) {
  console.error(`Error: '${targetDir}' is not a directory`);
  process.exit(1);
}

if (isDryRun) {
  console.log(`[DRY RUN] Previewing cleanup in: ${targetDir}`);
  console.log("Ignoring: node_modules, cdk.out, dist");
  console.log("");
} else {
  console.log(`Cleaning up compiled files in: ${targetDir}`);
  console.log("Ignoring: node_modules, cdk.out, dist");
  console.log("");
}

// Start the spinner
const spinnerMessage = isDryRun
  ? "Scanning for files that would be deleted..."
  : "Scanning for compiled files...";
startSpinner(spinnerMessage);

// Counters and error tracking
let jsDeleted: number = 0;
let dtsDeleted: number = 0;
const errors: string[] = [];

// Function to find files recursively, excluding specified directories
function findFiles(
  dir: string,
  extension: string,
  excludeDirs: string[] = []
): string[] {
  const files: string[] = [];

  function traverse(currentDir: string): void {
    try {
      const entries = fs.readdirSync(currentDir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(currentDir, entry.name);

        if (entry.isDirectory()) {
          // Skip excluded directories
          if (!excludeDirs.includes(entry.name)) {
            traverse(fullPath);
          }
        } else if (entry.isFile() && entry.name.endsWith(extension)) {
          files.push(fullPath);
        }
      }
    } catch (err) {
      const error = err as Error;
      errors.push(`Error reading directory ${currentDir}: ${error.message}`);
    }
  }

  traverse(dir);
  return files;
}

// Function to safely delete a file
function safeDelete(filePath: string, dryRun: boolean = false): boolean {
  if (dryRun) {
    // In dry-run mode, just report what would be deleted
    return true;
  }

  try {
    fs.unlinkSync(filePath);
    return true;
  } catch (err) {
    const error = err as Error;
    errors.push(`Failed to delete: ${filePath} - ${error.message}`);
    return false;
  }
}

// Process .js files
const jsFiles: string[] = findFiles(targetDir, ".js", [
  "node_modules",
  "cdk.out",
  "dist",
]);
for (const jsFile of jsFiles) {
  const baseName = jsFile.slice(0, -3); // Remove .js extension
  const tsFile = baseName + ".ts";
  const tsxFile = baseName + ".tsx";

  if (fs.existsSync(tsFile) || fs.existsSync(tsxFile)) {
    if (safeDelete(jsFile, isDryRun)) {
      jsDeleted++;
    }
  }
}

// Process .jsx files
const jsxFiles: string[] = findFiles(targetDir, ".jsx", [
  "node_modules",
  "cdk.out",
  "dist",
]);
for (const jsxFile of jsxFiles) {
  const baseName = jsxFile.slice(0, -4); // Remove .jsx extension
  const tsFile = baseName + ".ts";
  const tsxFile = baseName + ".tsx";

  if (fs.existsSync(tsFile) || fs.existsSync(tsxFile)) {
    if (safeDelete(jsxFile, isDryRun)) {
      jsDeleted++;
    }
  }
}

// Process .d.ts files
const dtsFiles: string[] = findFiles(targetDir, ".d.ts", [
  "node_modules",
  "cdk.out",
  "dist",
]);
for (const dtsFile of dtsFiles) {
  const baseName = dtsFile.slice(0, -5); // Remove .d.ts extension
  const tsFile = baseName + ".ts";
  const tsxFile = baseName + ".tsx";

  if (fs.existsSync(tsFile) || fs.existsSync(tsxFile)) {
    if (safeDelete(dtsFile, isDryRun)) {
      dtsDeleted++;
    }
  }
}

// Stop the spinner
stopSpinner();

// Report results
console.log("");
if (isDryRun) {
  console.log("[DRY RUN] Preview complete!");
  console.log("");
  console.log("Files that would be removed:");
  console.log(`  .js/.jsx files: ${jsDeleted}`);
  console.log(`  .d.ts files: ${dtsDeleted}`);
  console.log(`  Total: ${jsDeleted + dtsDeleted}`);
} else {
  console.log("Cleanup complete!");
  console.log("");
  console.log("Summary:");
  console.log(`  .js/.jsx files removed: ${jsDeleted}`);
  console.log(`  .d.ts files removed: ${dtsDeleted}`);
  console.log(`  Total files removed: ${jsDeleted + dtsDeleted}`);
}

// Report errors if any
if (errors.length > 0) {
  console.log("");
  console.log("Errors encountered:");
  for (const error of errors) {
    console.log(`  ${error}`);
  }
  process.exit(1);
} else {
  console.log("");
  console.log("No errors encountered.");
  process.exit(0);
}
