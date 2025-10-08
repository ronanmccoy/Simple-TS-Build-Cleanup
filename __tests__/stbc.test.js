const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const os = require('os');

describe('stbc - Simple TypeScript Build Cleanup', () => {
  let testDir;

  beforeEach(() => {
    // Create a unique temporary directory for each test
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stbc-test-'));
  });

  afterEach(() => {
    // Clean up the test directory
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  // Helper function to create test files
  function createTestFile(relativePath, content = '') {
    const fullPath = path.join(testDir, relativePath);
    const dir = path.dirname(fullPath);
    
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    fs.writeFileSync(fullPath, content);
  }

  // Helper function to run stbc
  function runStbc(args = '') {
    const binPath = path.join(__dirname, '../dist/bin/stbc.js');
    try {
      return execSync(`node ${binPath} ${args}`, {
        cwd: testDir,
        encoding: 'utf8'
      });
    } catch (error) {
      return error.stdout || error.stderr;
    }
  }

  // Helper function to check if file exists
  function fileExists(relativePath) {
    return fs.existsSync(path.join(testDir, relativePath));
  }

  describe('Basic functionality', () => {
    test('should delete .js file when corresponding .ts file exists', () => {
      createTestFile('component.ts', 'export const Component = () => {};');
      createTestFile('component.js', 'export const Component = () => {};');

      runStbc();

      expect(fileExists('component.ts')).toBe(true);
      expect(fileExists('component.js')).toBe(false);
    });

    test('should delete .d.ts file when corresponding .ts file exists', () => {
      createTestFile('types.ts', 'export type MyType = string;');
      createTestFile('types.d.ts', 'export type MyType = string;');

      runStbc();

      expect(fileExists('types.ts')).toBe(true);
      expect(fileExists('types.d.ts')).toBe(false);
    });

    test('should delete both .js and .d.ts when .ts exists', () => {
      createTestFile('utils.ts', 'export const util = () => {};');
      createTestFile('utils.js', 'export const util = () => {};');
      createTestFile('utils.d.ts', 'export const util: () => void;');

      runStbc();

      expect(fileExists('utils.ts')).toBe(true);
      expect(fileExists('utils.js')).toBe(false);
      expect(fileExists('utils.d.ts')).toBe(false);
    });

    test('should NOT delete .js file when NO corresponding .ts file exists', () => {
      createTestFile('standalone.js', 'console.log("standalone");');

      runStbc();

      expect(fileExists('standalone.js')).toBe(true);
    });

    test('should NOT delete .d.ts file when NO corresponding .ts file exists', () => {
      createTestFile('types.d.ts', 'export type MyType = string;');

      runStbc();

      expect(fileExists('types.d.ts')).toBe(true);
    });
  });

  describe('Recursive directory handling', () => {
    test('should process nested directories', () => {
      createTestFile('src/components/Button.ts', '');
      createTestFile('src/components/Button.js', '');
      createTestFile('src/utils/helpers.ts', '');
      createTestFile('src/utils/helpers.d.ts', '');

      runStbc();

      expect(fileExists('src/components/Button.ts')).toBe(true);
      expect(fileExists('src/components/Button.js')).toBe(false);
      expect(fileExists('src/utils/helpers.ts')).toBe(true);
      expect(fileExists('src/utils/helpers.d.ts')).toBe(false);
    });

    test('should handle deeply nested structures', () => {
      createTestFile('src/app/features/auth/login/LoginForm.ts', '');
      createTestFile('src/app/features/auth/login/LoginForm.js', '');
      createTestFile('src/app/features/auth/login/LoginForm.d.ts', '');

      runStbc();

      expect(fileExists('src/app/features/auth/login/LoginForm.ts')).toBe(true);
      expect(fileExists('src/app/features/auth/login/LoginForm.js')).toBe(false);
      expect(fileExists('src/app/features/auth/login/LoginForm.d.ts')).toBe(false);
    });
  });

  describe('Ignored directories', () => {
    test('should ignore node_modules directory', () => {
      createTestFile('node_modules/package/index.ts', '');
      createTestFile('node_modules/package/index.js', '');
      createTestFile('src/app.ts', '');
      createTestFile('src/app.js', '');

      runStbc();

      // Files in node_modules should remain
      expect(fileExists('node_modules/package/index.ts')).toBe(true);
      expect(fileExists('node_modules/package/index.js')).toBe(true);
      
      // Files outside node_modules should be cleaned
      expect(fileExists('src/app.ts')).toBe(true);
      expect(fileExists('src/app.js')).toBe(false);
    });

    test('should ignore dist directory', () => {
      createTestFile('dist/bundle.ts', '');
      createTestFile('dist/bundle.js', '');
      createTestFile('src/app.ts', '');
      createTestFile('src/app.js', '');

      runStbc();

      // Files in dist should remain
      expect(fileExists('dist/bundle.ts')).toBe(true);
      expect(fileExists('dist/bundle.js')).toBe(true);
      
      // Files outside dist should be cleaned
      expect(fileExists('src/app.ts')).toBe(true);
      expect(fileExists('src/app.js')).toBe(false);
    });

    test('should ignore cdk.out directory', () => {
      createTestFile('cdk.out/asset.ts', '');
      createTestFile('cdk.out/asset.js', '');
      createTestFile('lib/stack.ts', '');
      createTestFile('lib/stack.js', '');

      runStbc();

      // Files in cdk.out should remain
      expect(fileExists('cdk.out/asset.ts')).toBe(true);
      expect(fileExists('cdk.out/asset.js')).toBe(true);
      
      // Files outside cdk.out should be cleaned
      expect(fileExists('lib/stack.ts')).toBe(true);
      expect(fileExists('lib/stack.js')).toBe(false);
    });
  });

  describe('Command-line flags', () => {
    test('should accept -d flag to specify directory', () => {
      const subDir = path.join(testDir, 'src');
      fs.mkdirSync(subDir);
      
      createTestFile('src/component.ts', '');
      createTestFile('src/component.js', '');
      createTestFile('other.ts', '');
      createTestFile('other.js', '');

      runStbc(`-d ${subDir}`);

      // Files in src should be cleaned
      expect(fileExists('src/component.ts')).toBe(true);
      expect(fileExists('src/component.js')).toBe(false);
      
      // Files outside src should NOT be cleaned
      expect(fileExists('other.ts')).toBe(true);
      expect(fileExists('other.js')).toBe(true);
    });

    test('should show help with --help flag', () => {
      const output = runStbc('--help');
      
      expect(output).toContain('Simple TypeScript Build Cleanup');
      expect(output).toContain('Usage:');
      expect(output).toContain('-d <directory>');
      expect(output).toContain('--help');
      expect(output).toContain('--version');
    });

    test('should show version with --version flag', () => {
      const output = runStbc('--version');
      const packageJson = require('../package.json');
      
      expect(output).toContain(packageJson.version);
    });
  });

  describe('Edge cases', () => {
    test('should handle files with special characters in names', () => {
      createTestFile('my-component.test.ts', '');
      createTestFile('my-component.test.js', '');
      createTestFile('util_helper.ts', '');
      createTestFile('util_helper.d.ts', '');

      runStbc();

      expect(fileExists('my-component.test.ts')).toBe(true);
      expect(fileExists('my-component.test.js')).toBe(false);
      expect(fileExists('util_helper.ts')).toBe(true);
      expect(fileExists('util_helper.d.ts')).toBe(false);
    });

    test('should handle empty directories gracefully', () => {
      fs.mkdirSync(path.join(testDir, 'empty'));
      
      const output = runStbc();
      
      expect(output).toContain('Cleanup complete');
      expect(output).toContain('Total files removed: 0');
    });

    test('should handle directory with no TypeScript files', () => {
      createTestFile('script.js', 'console.log("hello");');
      createTestFile('types.d.ts', 'export type MyType = string;');
      createTestFile('README.md', '# Project');

      runStbc();

      // All files should remain since no .ts files exist
      expect(fileExists('script.js')).toBe(true);
      expect(fileExists('types.d.ts')).toBe(true);
      expect(fileExists('README.md')).toBe(true);
    });

    test('should provide summary of files removed', () => {
      createTestFile('a.ts', '');
      createTestFile('a.js', '');
      createTestFile('b.ts', '');
      createTestFile('b.d.ts', '');

      const output = runStbc();

      expect(output).toContain('Cleanup complete');
      expect(output).toContain('.js files removed: 1');
      expect(output).toContain('.d.ts files removed: 1');
      expect(output).toContain('Total files removed: 2');
    });
  });

  describe('Real-world scenarios', () => {
    test('should clean typical Next.js project structure', () => {
      // Simulate Next.js structure
      createTestFile('pages/index.tsx', '');
      createTestFile('pages/index.js', '');
      createTestFile('components/Header.tsx', '');
      createTestFile('components/Header.js', '');
      createTestFile('components/Header.d.ts', '');
      createTestFile('utils/api.ts', '');
      createTestFile('utils/api.js', '');
      createTestFile('.next/build-manifest.json', ''); // Should be ignored if in dist-like dir

      runStbc();

      expect(fileExists('pages/index.tsx')).toBe(true);
      expect(fileExists('pages/index.js')).toBe(false);
      expect(fileExists('components/Header.tsx')).toBe(true);
      expect(fileExists('components/Header.js')).toBe(false);
      expect(fileExists('components/Header.d.ts')).toBe(false);
    });

    test('should clean typical Nest.js project structure', () => {
      // Simulate Nest.js structure
      createTestFile('src/app.controller.ts', '');
      createTestFile('src/app.controller.js', '');
      createTestFile('src/app.service.ts', '');
      createTestFile('src/app.service.js', '');
      createTestFile('src/app.service.d.ts', '');
      createTestFile('dist/main.js', ''); // Should be ignored

      runStbc();

      expect(fileExists('src/app.controller.ts')).toBe(true);
      expect(fileExists('src/app.controller.js')).toBe(false);
      expect(fileExists('src/app.service.ts')).toBe(true);
      expect(fileExists('src/app.service.js')).toBe(false);
      expect(fileExists('src/app.service.d.ts')).toBe(false);
      expect(fileExists('dist/main.js')).toBe(true);
    });
  });
});)).toBe(false);
      expect(fileExists('src/app/features/auth/login/LoginForm.d.ts')).toBe(false);
    });
  });

  describe('Ignored directories', () => {
    test('should ignore node_modules directory', () => {
      createTestFile('node_modules/package/index.ts', '');
      createTestFile('node_modules/package/index.js', '');
      createTestFile('src/app.ts', '');
      createTestFile('src/app.js', '');

      runStbc();

      // Files in node_modules should remain
      expect(fileExists('node_modules/package/index.ts')).toBe(true);
      expect(fileExists('node_modules/package/index.js')).toBe(true);
      
      // Files outside node_modules should be cleaned
      expect(fileExists('src/app.ts')).toBe(true);
      expect(fileExists('src/app.js')).toBe(false);
    });

    test('should ignore dist directory', () => {
      createTestFile('dist/bundle.ts', '');
      createTestFile('dist/bundle.js', '');
      createTestFile('src/app.ts', '');
      createTestFile('src/app.js', '');

      runStbc();

      // Files in dist should remain
      expect(fileExists('dist/bundle.ts')).toBe(true);
      expect(fileExists('dist/bundle.js')).toBe(true);
      
      // Files outside dist should be cleaned
      expect(fileExists('src/app.ts')).toBe(true);
      expect(fileExists('src/app.js')).toBe(false);
    });

    test('should ignore cdk.out directory', () => {
      createTestFile('cdk.out/asset.ts', '');
      createTestFile('cdk.out/asset.js', '');
      createTestFile('lib/stack.ts', '');
      createTestFile('lib/stack.js', '');

      runStbc();

      // Files in cdk.out should remain
      expect(fileExists('cdk.out/asset.ts')).toBe(true);
      expect(fileExists('cdk.out/asset.js')).toBe(true);
      
      // Files outside cdk.out should be cleaned
      expect(fileExists('lib/stack.ts')).toBe(true);
      expect(fileExists('lib/stack.js')).toBe(false);
    });
  });

  describe('Command-line flags', () => {
    test('should accept -d flag to specify directory', () => {
      const subDir = path.join(testDir, 'src');
      fs.mkdirSync(subDir);
      
      createTestFile('src/component.ts', '');
      createTestFile('src/component.js', '');
      createTestFile('other.ts', '');
      createTestFile('other.js', '');

      runStbc(`-d ${subDir}`);

      // Files in src should be cleaned
      expect(fileExists('src/component.ts')).toBe(true);
      expect(fileExists('src/component.js')).toBe(false);
      
      // Files outside src should NOT be cleaned
      expect(fileExists('other.ts')).toBe(true);
      expect(fileExists('other.js')).toBe(true);
    });

    test('should show help with --help flag', () => {
      const output = runStbc('--help');
      
      expect(output).toContain('Simple TypeScript Build Cleanup');
      expect(output).toContain('Usage:');
      expect(output).toContain('-d <directory>');
      expect(output).toContain('--help');
      expect(output).toContain('--version');
    });

    test('should show version with --version flag', () => {
      const output = runStbc('--version');
      const packageJson = require('../package.json');
      
      expect(output).toContain(packageJson.version);
    });
  });

  describe('Edge cases', () => {
    test('should handle files with special characters in names', () => {
      createTestFile('my-component.test.ts', '');
      createTestFile('my-component.test.js', '');
      createTestFile('util_helper.ts', '');
      createTestFile('util_helper.d.ts', '');

      runStbc();

      expect(fileExists('my-component.test.ts')).toBe(true);
      expect(fileExists('my-component.test.js')).toBe(false);
      expect(fileExists('util_helper.ts')).toBe(true);
      expect(fileExists('util_helper.d.ts')).toBe(false);
    });

    test('should handle empty directories gracefully', () => {
      fs.mkdirSync(path.join(testDir, 'empty'));
      
      const output = runStbc();
      
      expect(output).toContain('Cleanup complete');
      expect(output).toContain('Total files removed: 0');
    });

    test('should handle directory with no TypeScript files', () => {
      createTestFile('script.js', 'console.log("hello");');
      createTestFile('types.d.ts', 'export type MyType = string;');
      createTestFile('README.md', '# Project');

      runStbc();

      // All files should remain since no .ts files exist
      expect(fileExists('script.js')).toBe(true);
      expect(fileExists('types.d.ts')).toBe(true);
      expect(fileExists('README.md')).toBe(true);
    });

    test('should provide summary of files removed', () => {
      createTestFile('a.ts', '');
      createTestFile('a.js', '');
      createTestFile('b.ts', '');
      createTestFile('b.d.ts', '');

      const output = runStbc();

      expect(output).toContain('Cleanup complete');
      expect(output).toContain('.js files removed: 1');
      expect(output).toContain('.d.ts files removed: 1');
      expect(output).toContain('Total files removed: 2');
    });
  });

  describe('Real-world scenarios', () => {
    test('should clean typical Next.js project structure', () => {
      // Simulate Next.js structure
      createTestFile('pages/index.tsx', '');
      createTestFile('pages/index.js', '');
      createTestFile('components/Header.tsx', '');
      createTestFile('components/Header.js', '');
      createTestFile('components/Header.d.ts', '');
      createTestFile('utils/api.ts', '');
      createTestFile('utils/api.js', '');
      createTestFile('.next/build-manifest.json', ''); // Should be ignored if in dist-like dir

      runStbc();

      expect(fileExists('pages/index.tsx')).toBe(true);
      expect(fileExists('pages/index.js')).toBe(false);
      expect(fileExists('components/Header.tsx')).toBe(true);
      expect(fileExists('components/Header.js')).toBe(false);
      expect(fileExists('components/Header.d.ts')).toBe(false);
    });

    test('should clean typical Nest.js project structure', () => {
      // Simulate Nest.js structure
      createTestFile('src/app.controller.ts', '');
      createTestFile('src/app.controller.js', '');
      createTestFile('src/app.service.ts', '');
      createTestFile('src/app.service.js', '');
      createTestFile('src/app.service.d.ts', '');
      createTestFile('dist/main.js', ''); // Should be ignored

      runStbc();

      expect(fileExists('src/app.controller.ts')).toBe(true);
      expect(fileExists('src/app.controller.js')).toBe(false);
      expect(fileExists('src/app.service.ts')).toBe(true);
      expect(fileExists('src/app.service.js')).toBe(false);
      expect(fileExists('src/app.service.d.ts')).toBe(false);
      expect(fileExists('dist/main.js')).toBe(true);
    });
  });
});