# simple-ts-build-cleanup (stbc)

A Node.js CLI tool that automatically removes compiled JavaScript and TypeScript declaration files when their corresponding TypeScript source files exist.

This is a practice project to build an NPM package. The basic foundation of this was 'vibe coded' with Claude.ai. This is in no way related to other similar packages out there that are most likely better and more sophisticated.

## Quick Start

```bash
# Run in current directory
npx simple-ts-build-cleanup

# Or use the short command
npx stbc

# Run in specific directory
npx stbc -d /path/to/your/project

# Get help
npx stbc --help

# Check version
npx stbc --version
```

## What it does

This tool recursively searches through a project directory and removes:

- `.js` and `.jsx` files that have a corresponding `.ts` or `.tsx` file with the same name
- `.d.ts` files that have a corresponding `.ts` or `.tsx` file with the same name

Perfect for cleaning up compiled artifacts in TypeScript or React projects where you want to keep only the source `.ts` and `.tsx` files.

## Ignored Directories

The tool automatically skips these common build/dependency directories:

- `node_modules/`
- `cdk.out/`
- `dist/`

## Installation

### Global Installation

```bash
npm install -g simple-ts-build-cleanup
```

Then use anywhere:

```bash
stbc
```

### One-time Use (Recommended)

```bash
npx stbc
```

## Usage

### Command Options

```bash
stbc [options]
```

**Options:**

- `-d <directory>` - Specify a directory to clean (default: current directory)
- `--help` - Show help message
- `--version` - Show version number
- `--dry-run` - Preview what would be deleted without actually deleting

### Basic Usage

```bash
# Clean current directory
stbc

# Clean specific directory
stbc -d ./src

# Clean parent directory
stbc -d ..

# Clean absolute path
stbc -d /Users/username/projects/my-app
```

### Common Workflows

**Next.js Project:**

```bash
cd my-nextjs-app
stbc
```

**Nest.js Project:**

```bash
cd my-nestjs-api
stbc
```

**Clean specific folder:**

```bash
stbc -d ./packages/ui
```

**Monorepo:**

```bash
# Clean from root (will skip node_modules in each package)
stbc

# Or clean specific package
stbc -d packages/api
```

## Example Output

```
Cleaning up compiled files in: /Users/username/projects/my-app
Ignoring: node_modules, cdk.out, dist

⠋ Scanning for compiled files...

Cleanup complete!

Summary:
  .js/.jsx files removed: 15
  .d.ts files removed: 12
  Total files removed: 27

No errors encountered.
```

## When to Use

**Perfect for:**

- After switching branches that have different compiled states
- Cleaning up after TypeScript compilation experiments
- Preparing projects for version control commits
- Troubleshooting TypeScript build issues
- Setting up clean development environments

**Great with:**

- Next.js applications
- Nest.js server projects
- React TypeScript components
- Node.js TypeScript APIs
- Any TypeScript project with build artifacts

## Error Handling

If files cannot be deleted (permissions, locks, etc.), the tool will:

- Continue processing other files
- Collect and display all errors
- Exit with appropriate status codes

```
Cleanup complete!

Summary:
  .js/.jsx files removed: 15
  .d.ts files removed: 10
  Total files removed: 25

Errors encountered:
  Failed to delete: src/locked-file.js - EACCES: permission denied
```

## Safety Features

- ✅ Only deletes compiled files when TypeScript source exists
- ✅ Skips build and dependency directories automatically
- ✅ Handles filenames with spaces and special characters
- ✅ Provides detailed feedback about operations
- ✅ Continues operation even if individual deletions fail
- ✅ No configuration required - works out of the box

## Requirements

- Node.js 14.0.0 or higher
- Works on macOS, Linux, and Windows

## Integration with Package Scripts

Add to your `package.json` scripts:

```json
{
  "scripts": {
    "clean": "stbc",
    "clean:src": "stbc -d ./src",
    "dev:clean": "stbc && npm run dev",
    "build:clean": "stbc && npm run build"
  }
}
```

Then use:

```bash
npm run clean
npm run clean:src
npm run dev:clean
npm run build:clean
```

## License

MIT
