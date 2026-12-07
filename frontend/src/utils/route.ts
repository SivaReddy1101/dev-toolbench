/**
 * Addresses: "/" home, "/privacy" the privacy page, "/all" and "/all?cat=JSON%20Tools" for the tool list, "/<tool-id>" for a tool (e.g.
 * "/json-formatter"). A tool may keep its own state after "#" (e.g. "/zpl-previewer#zpl=…"). Old links of the form
 * "#tool=<id>&…" and "#all&cat=…" still work: they are rewritten to the new address.
 */

export type Route =
  | { kind: 'home' }
  | { kind: 'all'; cat: string | null }
  | { kind: 'tool'; id: string }
  | { kind: 'privacy' }
  | { kind: 'not-found'; path: string };

export const PRIVACY_PATH = '/privacy';

export function toolPath(id: string): string {
  return `/${encodeURIComponent(id)}`;
}

export function allPath(cat?: string | null): string {
  return cat ? `/all?cat=${encodeURIComponent(cat)}` : '/all';
}

interface Where {
  pathname: string;
  search: string;
  hash: string;
}

/** Reads the address. `redirect` is set when the address should be replaced (old hash links, "x.html", "x/"). */
export function parseLocation(loc: Where, isTool: (id: string) => boolean): { route: Route; redirect?: string } {
  const hash = loc.hash;
  if (hash.startsWith('#tool=')) {
    const [first, ...rest] = hash.slice('#tool='.length).split('&');
    const id = decodeURIComponent(first);
    if (isTool(id)) return { route: { kind: 'tool', id }, redirect: toolPath(id) + (rest.length ? `#${rest.join('&')}` : '') };
  }
  if (hash === '#all' || hash.startsWith('#all&')) {
    const cat = new URLSearchParams(hash.slice(1).split('&').slice(1).join('&')).get('cat') || null;
    return { route: { kind: 'all', cat }, redirect: allPath(cat) };
  }

  let path = loc.pathname;
  let cleaned = path.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  if (cleaned.length > 1) cleaned = cleaned.replace(/\/+$/, '');
  const redirect = cleaned !== path ? cleaned + loc.search + hash : undefined;
  path = cleaned;

  if (path === '/' || path === '') return { route: { kind: 'home' }, redirect };
  if (path === PRIVACY_PATH) return { route: { kind: 'privacy' }, redirect };
  if (path === '/all') return { route: { kind: 'all', cat: new URLSearchParams(loc.search).get('cat') || null }, redirect };
  let id: string;
  try {
    id = decodeURIComponent(path.slice(1));
  } catch {
    id = path.slice(1);
  }
  if (isTool(id)) return { route: { kind: 'tool', id }, redirect };
  return { route: { kind: 'not-found', path }, redirect };
}

/** Event fired on window after `navigate`, so the app can follow addresses changed from inside a tool. */
export const NAVIGATE_EVENT = 'devtoolbench:navigate';

/** Goes to another page of the app without reloading (History API). */
export function navigate(path: string, { replace = false } = {}): void {
  const here = window.location.pathname + window.location.search + window.location.hash;
  if (path !== here) {
    if (replace) history.replaceState(null, '', path);
    else history.pushState(null, '', path);
  }
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}

/** For link clicks: true when the browser should handle it (new tab, new window, download, middle click). */
export function isModifiedClick(e: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }): boolean {
  return e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
}
