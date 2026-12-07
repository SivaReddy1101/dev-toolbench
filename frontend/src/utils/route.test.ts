import { describe, expect, it } from 'vitest';
import { allPath, parseLocation, toolPath } from './route';

const isTool = (id: string) => ['json-formatter', 'zpl-previewer'].includes(id);
const at = (pathname: string, search = '', hash = '') => parseLocation({ pathname, search, hash }, isTool);

describe('routes', () => {
  it('reads home, all, a category and a tool', () => {
    expect(at('/').route).toEqual({ kind: 'home' });
    expect(at('/all').route).toEqual({ kind: 'all', cat: null });
    expect(at('/all', '?cat=JSON%20Tools').route).toEqual({ kind: 'all', cat: 'JSON Tools' });
    expect(at('/privacy')).toEqual({ route: { kind: 'privacy' } });
    expect(at('/privacy.html')).toEqual({ route: { kind: 'privacy' }, redirect: '/privacy' });
    expect(at('/json-formatter')).toEqual({ route: { kind: 'tool', id: 'json-formatter' } });
  });

  it('builds the same addresses', () => {
    expect(toolPath('json-formatter')).toBe('/json-formatter');
    expect(allPath('JSON Tools')).toBe('/all?cat=JSON%20Tools');
    expect(allPath(null)).toBe('/all');
  });

  it('rewrites old hash links and keeps tool state after #', () => {
    expect(at('/', '', '#tool=zpl-previewer&zpl=abc')).toEqual({ route: { kind: 'tool', id: 'zpl-previewer' }, redirect: '/zpl-previewer#zpl=abc' });
    expect(at('/', '', '#tool=json-formatter').redirect).toBe('/json-formatter');
    expect(at('/', '', '#all&cat=JSON%20Tools')).toEqual({ route: { kind: 'all', cat: 'JSON Tools' }, redirect: '/all?cat=JSON%20Tools' });
  });

  it('tidies .html and trailing slashes', () => {
    expect(at('/json-formatter.html')).toEqual({ route: { kind: 'tool', id: 'json-formatter' }, redirect: '/json-formatter' });
    expect(at('/json-formatter/', '', '#x')).toEqual({ route: { kind: 'tool', id: 'json-formatter' }, redirect: '/json-formatter#x' });
    expect(at('/index.html').route).toEqual({ kind: 'home' });
  });

  it('keeps a tool hash that is not a route', () => {
    expect(at('/zpl-previewer', '', '#zpl=abc')).toEqual({ route: { kind: 'tool', id: 'zpl-previewer' } });
  });

  it('reports unknown addresses', () => {
    expect(at('/nope').route).toEqual({ kind: 'not-found', path: '/nope' });
  });
});
