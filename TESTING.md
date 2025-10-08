# Testing Guide for simple-ts-build-cleanup

This document explains the testing strategy and how to run tests for the `stbc` tool.

## Testing Approach

We use **integration/end-to-end tests** rather than pure unit tests because:

- The core functionality involves file system operations
- We want to test actual behavior, not just isolated functions
- Integration tests provide confidence that the tool works correctly in real scenarios

## Test Framework

- **Jest** - Testing framework
- **Node.js fs module** - For creating test fixtures and verifying results
- **Temporary directories** - Each test runs in isolation with its own temp directory

## Running Tests

### Install dependencies

```bash
npm install
```

### Run all tests

```bash
npm test
```

### Run tests in watch mode (during development)

```bash
npm run test:watch
```

### Run tests with coverage report

```bash
npm run test:coverage
```

## Test Structure

The test suite is organized into the following categories:

### 1. Basic Functionality

Tests core cleanup behavior:

- Deleting `.js` files when `.ts` exists
- Deleting `.d.ts` files when `.ts` exists
- NOT deleting files when no corresponding `.ts` exists
- Handling both `.js` and `.d.ts` together

### 2. Recursive Directory Handling

Tests directory traversal:

- Processing nested directories
- Handling deeply nested structures
- Maintaining directory structure

### 3. Ignored Directories

Tests that certain directories are skipped:

- `node_modules/`
- `dist/`
- `cdk.out/`

### 4. Command-line Flags

Tests CLI argument handling:

- `-d` flag for directory specification
- `--help` flag
- `--version` flag

### 5. Edge Cases

Tests unusual scenarios:

- Files with special characters
- Empty directories
- Directories with no TypeScript files
- Summary output verification

### 6. Real-world Scenarios

Tests realistic project structures:

- Next.js projects
- Nest.js projects
- Typical directory layouts

## Test Coverage Goals

- **Lines**: 80%
- **Functions**: 80%
- **Branches**: 70%
- **Statements**: 80%

## Writing New Tests

When adding new features, follow this pattern:

```javascript
test("should describe what it tests", () => {
  // 1. Setup - create test files
  createTestFile("path/to/file.ts", "content");
  createTestFile("path/to/file.js", "content");

  // 2. Execute - run the tool
  runStbc();

  // 3. Assert - verify the results
  expect(fileExists("path/to/file.ts")).toBe(true);
  expect(fileExists("path/to/file.js")).toBe(false);
});
```

## Test Isolation

Each test:

1. Gets its own temporary directory
2. Runs independently
3. Cleans up after itself
4. Cannot affect other tests

## Continuous Integration

These tests are suitable for CI/CD pipelines:

- Fast execution (typically < 10 seconds)
- No external dependencies
- Deterministic results
- Cross-platform compatible

## Debugging Tests

To debug a specific test:

```bash
# Run a single test file
npm test -- __tests__/stbc.test.js

# Run tests matching a pattern
npm test -- -t "should delete .js file"

# Run with verbose output
npm test -- --verbose
```

## Common Issues

**Tests failing on Windows?**

- Path separators might differ
- Use `path.join()` for all paths

**Temporary directory not cleaning up?**

- Check file permissions
- Ensure no processes are holding file handles

**Timing issues?**

- File system operations should be synchronous in tests
- Avoid race conditions

## Future Test Improvements

Potential additions:

- Performance benchmarks for large directories
- Tests with symbolic links
- Permission error scenarios
- Concurrent execution tests
- Tests with locked files
