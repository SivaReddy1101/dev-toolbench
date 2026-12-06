import { describe, expect, it } from 'vitest';
import { generateBoilerplate, slugifyProject, STACKS } from './boilerplates';

describe('boilerplates', () => {
  it('generates non-empty files for every supported tech stack', () => {
    for (const stack of STACKS) {
      const files = generateBoilerplate(stack.id, {
        projectName: 'Demo Service',
        port: stack.defaultPort,
        includeDocker: true,
        includeTests: true,
      });

      expect(files.length, stack.id).toBeGreaterThanOrEqual(2);
      for (const f of files) {
        expect(f.path.trim().length, `${stack.id}:${f.path}`).toBeGreaterThan(0);
        expect(f.content.trim().length, `${stack.id}:${f.path}`).toBeGreaterThan(0);
      }
    }
  });

  it('keeps quotes and markup in the project name out of generated code', () => {
    const java = generateBoilerplate('java-cli', { projectName: 'My "App" <x>', port: 1, includeDocker: false, includeTests: false });
    expect(java.find((f) => f.path.endsWith('App.java'))?.content).toContain('greet("My App x")');
    const py = generateBoilerplate('python-cli', { projectName: '2fa tool', port: 1, includeDocker: false, includeTests: true });
    expect(py.some((f) => f.path === 'src/app_2fa_tool/cli.py')).toBe(true);
  });

  it('respects projectName, port, includeDocker, and includeTests options', () => {
    const withAll = generateBoilerplate('python-fastapi', {
      projectName: 'Orders API',
      port: 9001,
      includeDocker: true,
      includeTests: true,
    });
    expect(withAll.some((f) => f.path === 'Dockerfile')).toBe(true);
    expect(withAll.some((f) => f.path === 'tests/test_main.py')).toBe(true);
    expect(withAll.find((f) => f.path === 'Dockerfile')?.content).toContain('9001');

    const minimal = generateBoilerplate('python-fastapi', {
      projectName: 'Orders API',
      port: 9001,
      includeDocker: false,
      includeTests: false,
    });
    expect(minimal.some((f) => f.path === 'Dockerfile')).toBe(false);
    expect(minimal.some((f) => f.path === 'tests/test_main.py')).toBe(false);
  });

  it('slugifies project names cleanly', () => {
    expect(slugifyProject('My Cool API!')).toBe('my-cool-api');
    expect(slugifyProject('   ')).toBe('my-app');
  });
});
