/** Flexbox / CSS Grid layout state and the CSS, HTML and Tailwind it produces (used by the Flexbox & Grid Playground). */

export type LayoutMode = 'flex' | 'grid';
export type GapUnit = 'px' | 'rem' | 'em' | '%';

export interface FlexSettings {
  direction: 'row' | 'row-reverse' | 'column' | 'column-reverse';
  wrap: 'nowrap' | 'wrap' | 'wrap-reverse';
  justifyContent: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
  alignItems: 'stretch' | 'flex-start' | 'center' | 'flex-end' | 'baseline';
  alignContent: 'normal' | 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'stretch';
}

/** An item placed on the grid by hand (1-based lines, like CSS). */
export interface GridArea {
  id: number;
  name: string;
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
}

export interface GridSettings {
  /** auto: items flow into the columns; manual: items are drawn on the grid. */
  placement: 'auto' | 'manual';
  // auto placement
  columns: string;
  rows: string;
  autoFlow: 'row' | 'column' | 'row dense' | 'column dense';
  // manual placement
  colTracks: string[];
  rowTracks: string[];
  areas: GridArea[];
  /** Write grid-template-areas with names instead of line numbers. */
  useAreaNames: boolean;
  // both
  justifyItems: 'stretch' | 'start' | 'center' | 'end';
  alignItems: 'stretch' | 'start' | 'center' | 'end';
  justifyContent: 'normal' | 'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly';
  alignContent: 'normal' | 'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly';
}

export interface ItemSettings {
  // flex
  grow: number;
  shrink: number;
  basis: string;
  order: number;
  // grid
  colSpan: number;
  rowSpan: number;
  justifySelf: 'auto' | 'start' | 'center' | 'end' | 'stretch';
  // both
  alignSelf: 'auto' | 'flex-start' | 'start' | 'center' | 'flex-end' | 'end' | 'stretch' | 'baseline';
}

export interface LayoutState {
  mode: LayoutMode;
  selector: string;
  rowGap: number;
  columnGap: number;
  gapUnit: GapUnit;
  itemCount: number;
  flex: FlexSettings;
  grid: GridSettings;
  /** Per-item overrides by 1-based position; key 0 holds the rule for every item (`> .item`). */
  items: Record<number, Partial<ItemSettings>>;
}

export const DEFAULT_ITEM: ItemSettings = { grow: 0, shrink: 1, basis: 'auto', order: 0, colSpan: 1, rowSpan: 1, justifySelf: 'auto', alignSelf: 'auto' };

export const DEFAULT_GRID: GridSettings = {
  placement: 'auto',
  columns: 'repeat(3, 1fr)',
  rows: 'auto',
  autoFlow: 'row',
  colTracks: ['1fr', '1fr', '1fr', '1fr'],
  rowTracks: ['1fr', '1fr', '1fr'],
  areas: [],
  useAreaNames: false,
  justifyItems: 'stretch',
  alignItems: 'stretch',
  justifyContent: 'normal',
  alignContent: 'normal',
};

export const DEFAULT_LAYOUT: LayoutState = {
  mode: 'flex',
  selector: '.container',
  rowGap: 16,
  columnGap: 16,
  gapUnit: 'px',
  itemCount: 5,
  flex: { direction: 'row', wrap: 'wrap', justifyContent: 'flex-start', alignItems: 'stretch', alignContent: 'normal' },
  grid: DEFAULT_GRID,
  items: {},
};

const isManual = (s: LayoutState) => s.mode === 'grid' && s.grid.placement === 'manual';

/** Number of items in the layout (drawn areas in manual grid mode). */
export function itemTotal(s: LayoutState): number {
  return isManual(s) ? s.grid.areas.length : s.itemCount;
}

/** "1fr 1fr 1fr" → "repeat(3, 1fr)"; mixed tracks are written out. */
export function compressTracks(tracks: string[]): string {
  const t = tracks.map((x) => x.trim() || '1fr');
  if (t.length > 1 && t.every((x) => x === t[0])) return `repeat(${t.length}, ${t[0]})`;
  return t.join(' ');
}

/** CSS identifier for an area / class name. */
export function cleanName(name: string, fallback: string): string {
  const n = name.trim().replace(/\s+/g, '-').replace(/[^A-Za-z0-9_-]/g, '');
  return /^[A-Za-z_]/.test(n) ? n : fallback;
}

export const areaName = (a: GridArea) => cleanName(a.name, `item${a.id}`);

/** The grid-template-areas rows, or null when two areas overlap (names cannot describe that). */
export function areaTemplate(g: GridSettings): string[] | null {
  const rows = g.rowTracks.length;
  const cols = g.colTracks.length;
  const cells: string[][] = Array.from({ length: rows }, () => Array<string>(cols).fill('.'));
  for (const a of g.areas) {
    for (let r = a.row; r < a.row + a.rowSpan; r++) {
      for (let c = a.col; c < a.col + a.colSpan; c++) {
        if (r > rows || c > cols) continue;
        if (cells[r - 1][c - 1] !== '.') return null;
        cells[r - 1][c - 1] = areaName(a);
      }
    }
  }
  // all names must be unique for the template to mean anything
  const names = g.areas.map(areaName);
  if (new Set(names).size !== names.length) return null;
  return cells.map((row) => `"${row.join(' ')}"`);
}

export const gridAreaLines = (a: GridArea) => `${a.row} / ${a.col} / ${a.row + a.rowSpan} / ${a.col + a.colSpan}`;

/** Whether names will actually be written (asked for and possible). */
export function usesAreaNames(s: LayoutState): boolean {
  return isManual(s) && s.grid.useAreaNames && s.grid.areas.length > 0 && areaTemplate(s.grid) !== null;
}

function gapValue(s: LayoutState, n: number) {
  return n ? `${n}${s.gapUnit ?? 'px'}` : '0';
}

/** The container's CSS declarations (name → value), only those that differ from the browser default. */
export function containerDeclarations(s: LayoutState): [string, string][] {
  const d: [string, string][] = [['display', s.mode === 'flex' ? 'flex' : 'grid']];
  if (s.mode === 'flex') {
    const f = s.flex;
    if (f.direction !== 'row') d.push(['flex-direction', f.direction]);
    if (f.wrap !== 'nowrap') d.push(['flex-wrap', f.wrap]);
    if (f.justifyContent !== 'flex-start') d.push(['justify-content', f.justifyContent]);
    if (f.alignItems !== 'stretch') d.push(['align-items', f.alignItems]);
    // align-content only does something when lines wrap
    if (f.wrap !== 'nowrap' && f.alignContent !== 'normal') d.push(['align-content', f.alignContent]);
  } else {
    const g = s.grid;
    if (g.placement === 'manual') {
      d.push(['grid-template-columns', compressTracks(g.colTracks)]);
      d.push(['grid-template-rows', compressTracks(g.rowTracks)]);
      if (usesAreaNames(s)) d.push(['grid-template-areas', '\n    ' + areaTemplate(g)!.join('\n    ')]);
    } else {
      d.push(['grid-template-columns', g.columns.trim() || 'none']);
      if (g.rows.trim() && g.rows.trim() !== 'auto') d.push(['grid-template-rows', g.rows.trim()]);
      if (g.autoFlow !== 'row') d.push(['grid-auto-flow', g.autoFlow]);
    }
    if (g.justifyItems !== 'stretch') d.push(['justify-items', g.justifyItems]);
    if (g.alignItems !== 'stretch') d.push(['align-items', g.alignItems]);
    if (g.justifyContent !== 'normal') d.push(['justify-content', g.justifyContent]);
    if (g.alignContent !== 'normal') d.push(['align-content', g.alignContent]);
  }
  if (s.rowGap === s.columnGap) {
    if (s.rowGap) d.push(['gap', gapValue(s, s.rowGap)]);
  } else d.push(['gap', `${gapValue(s, s.rowGap)} ${gapValue(s, s.columnGap)}`]);
  return d;
}

/**
 * One item's CSS declarations for the current mode: only what differs from `base`
 * (the browser default, or the all-items rule when writing a single item's rule).
 * `placed` = the item is positioned by a drawn grid area, so spans are not written.
 */
export function itemDeclarations(
  mode: LayoutMode,
  over: Partial<ItemSettings> | undefined,
  base: Partial<ItemSettings> = {},
  placed = false,
): [string, string][] {
  const b = { ...DEFAULT_ITEM, ...base };
  const it = { ...b, ...over };
  const d: [string, string][] = [];
  if (mode === 'flex') {
    if (it.grow !== b.grow || it.shrink !== b.shrink || (it.basis || 'auto') !== (b.basis || 'auto')) d.push(['flex', `${it.grow} ${it.shrink} ${it.basis || 'auto'}`]);
    if (it.order !== b.order) d.push(['order', String(it.order)]);
    if (it.alignSelf !== b.alignSelf) d.push(['align-self', it.alignSelf.replace(/^(start|end)$/, 'flex-$1')]);
  } else {
    if (!placed && it.colSpan !== b.colSpan) d.push(['grid-column', `span ${it.colSpan}`]);
    if (!placed && it.rowSpan !== b.rowSpan) d.push(['grid-row', `span ${it.rowSpan}`]);
    if (it.justifySelf !== b.justifySelf) d.push(['justify-self', it.justifySelf]);
    if (it.alignSelf !== b.alignSelf) d.push(['align-self', it.alignSelf.replace(/^flex-/, '')]);
  }
  return d;
}

/** What item n (1-based) ends up with in the preview: its grid area, the all-items rule, then its own settings. */
export function effectiveItemDeclarations(s: LayoutState, n: number): [string, string][] {
  if (isManual(s)) {
    const a = s.grid.areas[n - 1];
    return [...(a ? ([['grid-area', gridAreaLines(a)]] as [string, string][]) : []), ...itemDeclarations('grid', { ...s.items[0], ...s.items[n] }, {}, true)];
  }
  return itemDeclarations(s.mode, { ...s.items[0], ...s.items[n] });
}

const block = (selector: string, decls: [string, string][]) => `${selector} {\n${decls.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`;

const containerClass = (s: LayoutState) => cleanName((s.selector.trim() || '.container').replace(/^\./, ''), 'container');

export function layoutCss(s: LayoutState): string {
  const sel = s.selector.trim() || '.container';
  const parts = [block(sel, containerDeclarations(s))];
  const manual = isManual(s);
  const all = itemDeclarations(s.mode, s.items[0], {}, manual);
  if (all.length) parts.push(block(`${sel} > ${manual ? '*' : '.item'}`, all));
  if (manual) {
    const names = usesAreaNames(s);
    s.grid.areas.forEach((a, i) => {
      const own = itemDeclarations('grid', s.items[i + 1], s.items[0], true);
      parts.push(block(`.${areaName(a)}`, [['grid-area', names ? areaName(a) : gridAreaLines(a)], ...own]));
    });
  } else {
    for (let i = 1; i <= s.itemCount; i++) {
      const d = itemDeclarations(s.mode, s.items[i], s.items[0]);
      if (d.length) parts.push(block(`${sel} > :nth-child(${i})`, d));
    }
  }
  return parts.join('\n\n');
}

export function layoutHtml(s: LayoutState): string {
  const cls = containerClass(s);
  const items = isManual(s)
    ? s.grid.areas.map((a) => `  <div class="${areaName(a)}">${a.name.trim() || a.id}</div>`)
    : Array.from({ length: s.itemCount }, (_, i) => `  <div class="item">${i + 1}</div>`);
  return `<div class="${cls}">\n${items.join('\n')}\n</div>`;
}

// ---------- Tailwind ----------

const arb = (v: string) => `[${v.trim().replace(/\s+/g, '_')}]`;

function twGap(prefix: string, n: number, unit: GapUnit): string {
  if (!n) return `${prefix}-0`;
  if (unit === 'px' && n % 4 === 0 && n / 4 <= 24) return `${prefix}-${n / 4}`;
  if (unit === 'rem' && (n * 4) % 1 === 0 && n * 4 <= 24) return `${prefix}-${n * 4}`;
  return `${prefix}-[${n}${unit}]`;
}

function twTemplate(prefix: 'grid-cols' | 'grid-rows', v: string): string | null {
  const t = v.trim();
  if (!t || t === 'auto' || t === 'none') return null;
  const m = /^repeat\((\d+),\s*(?:1fr|minmax\(0,\s*1fr\))\)$/.exec(t);
  if (m && Number(m[1]) <= 12) return `${prefix}-${m[1]}`;
  return `${prefix}-${arb(t)}`;
}

const TW_JUSTIFY: Record<string, string> = { 'flex-start': 'start', start: 'start', center: 'center', 'flex-end': 'end', end: 'end', 'space-between': 'between', 'space-around': 'around', 'space-evenly': 'evenly', stretch: 'stretch' };
const TW_ALIGN: Record<string, string> = { 'flex-start': 'start', start: 'start', center: 'center', 'flex-end': 'end', end: 'end', baseline: 'baseline', stretch: 'stretch' };

function twItem(mode: LayoutMode, over: Partial<ItemSettings> | undefined, placed: boolean): string[] {
  const it = { ...DEFAULT_ITEM, ...over };
  const c: string[] = [];
  if (mode === 'flex') {
    if (it.grow === 1 && it.shrink === 1 && it.basis === '0%') c.push('flex-1');
    else {
      if (it.grow) c.push(it.grow === 1 ? 'grow' : `grow-[${it.grow}]`);
      if (it.shrink !== 1) c.push(it.shrink === 0 ? 'shrink-0' : `shrink-[${it.shrink}]`);
      if (it.basis && it.basis !== 'auto') c.push(`basis-${arb(it.basis)}`);
    }
    if (it.order) c.push(it.order < 0 ? `-order-${-it.order}` : `order-${it.order}`);
  } else {
    if (!placed && it.colSpan > 1) c.push(`col-span-${it.colSpan}`);
    if (!placed && it.rowSpan > 1) c.push(`row-span-${it.rowSpan}`);
    if (it.justifySelf !== 'auto') c.push(`justify-self-${it.justifySelf}`);
  }
  if (it.alignSelf !== 'auto') c.push(`self-${TW_ALIGN[it.alignSelf] ?? it.alignSelf}`);
  return c;
}

/** The same layout as HTML with Tailwind CSS classes (arbitrary values where Tailwind has no class). */
export function layoutTailwind(s: LayoutState): string {
  const c: string[] = [];
  if (s.mode === 'flex') {
    const f = s.flex;
    c.push('flex');
    if (f.direction !== 'row') c.push({ 'row-reverse': 'flex-row-reverse', column: 'flex-col', 'column-reverse': 'flex-col-reverse' }[f.direction]);
    if (f.wrap !== 'nowrap') c.push(f.wrap === 'wrap' ? 'flex-wrap' : 'flex-wrap-reverse');
    if (f.justifyContent !== 'flex-start') c.push(`justify-${TW_JUSTIFY[f.justifyContent]}`);
    if (f.alignItems !== 'stretch') c.push(`items-${TW_ALIGN[f.alignItems]}`);
    if (f.wrap !== 'nowrap' && f.alignContent !== 'normal') c.push(`content-${TW_JUSTIFY[f.alignContent]}`);
  } else {
    const g = s.grid;
    c.push('grid');
    const cols = g.placement === 'manual' ? compressTracks(g.colTracks) : g.columns;
    const rows = g.placement === 'manual' ? compressTracks(g.rowTracks) : g.rows;
    const tc = twTemplate('grid-cols', cols);
    const tr = twTemplate('grid-rows', rows);
    if (tc) c.push(tc);
    if (tr) c.push(tr);
    if (g.placement === 'auto' && g.autoFlow !== 'row') c.push(`grid-flow-${g.autoFlow.replace(' ', '-')}`);
    if (g.justifyItems !== 'stretch') c.push(`justify-items-${g.justifyItems}`);
    if (g.alignItems !== 'stretch') c.push(`items-${g.alignItems}`);
    if (g.justifyContent !== 'normal') c.push(`justify-${TW_JUSTIFY[g.justifyContent]}`);
    if (g.alignContent !== 'normal') c.push(`content-${TW_JUSTIFY[g.alignContent]}`);
  }
  const unit = s.gapUnit ?? 'px';
  if (s.rowGap === s.columnGap) {
    if (s.rowGap) c.push(twGap('gap', s.rowGap, unit));
  } else c.push(twGap('gap-y', s.rowGap, unit), twGap('gap-x', s.columnGap, unit));

  const manual = isManual(s);
  const lines = manual
    ? s.grid.areas.map((a, i) => {
        const ic = [`col-start-${a.col}`, `col-span-${a.colSpan}`, `row-start-${a.row}`, `row-span-${a.rowSpan}`, ...twItem('grid', { ...s.items[0], ...s.items[i + 1] }, true)];
        return `  <div class="${ic.join(' ')}">${a.name.trim() || a.id}</div>`;
      })
    : Array.from({ length: s.itemCount }, (_, i) => {
        const ic = twItem(s.mode, { ...s.items[0], ...s.items[i + 1] }, false);
        return `  <div${ic.length ? ` class="${ic.join(' ')}"` : ''}>${i + 1}</div>`;
      });
  return `<div class="${c.join(' ')}">\n${lines.join('\n')}\n</div>`;
}

// ---------- Editing helpers for drawn grids ----------

/** Keep every area inside a grid of the given size (shrinks or drops areas that no longer fit). */
export function fitAreas(areas: GridArea[], cols: number, rows: number): GridArea[] {
  return areas
    .filter((a) => a.col <= cols && a.row <= rows)
    .map((a) => ({ ...a, colSpan: Math.min(a.colSpan, cols - a.col + 1), rowSpan: Math.min(a.rowSpan, rows - a.row + 1) }));
}

export function nextAreaId(areas: GridArea[]): number {
  return areas.reduce((m, a) => Math.max(m, a.id), 0) + 1;
}

// ---------- Presets ----------

export interface LayoutPreset {
  id: string;
  label: string;
  state: Partial<LayoutState>;
}

const area = (id: number, name: string, col: number, row: number, colSpan: number, rowSpan: number): GridArea => ({ id, name, col, row, colSpan, rowSpan });

export const LAYOUT_PRESETS: LayoutPreset[] = [
  { id: 'centre', label: 'Centre one thing', state: { mode: 'flex', itemCount: 1, flex: { ...DEFAULT_LAYOUT.flex, justifyContent: 'center', alignItems: 'center' }, items: {} } },
  { id: 'equal', label: 'Equal-width columns', state: { mode: 'flex', itemCount: 4, flex: { ...DEFAULT_LAYOUT.flex, wrap: 'nowrap' }, items: { 0: { grow: 1, basis: '0%' } } } },
  { id: 'navbar', label: 'Navigation bar', state: { mode: 'flex', itemCount: 4, flex: { ...DEFAULT_LAYOUT.flex, wrap: 'nowrap', alignItems: 'center' }, items: { 1: { grow: 1 } } } },
  { id: 'space-between', label: 'Spread out in a row', state: { mode: 'flex', itemCount: 4, flex: { ...DEFAULT_LAYOUT.flex, wrap: 'nowrap', justifyContent: 'space-between', alignItems: 'center' }, items: {} } },
  { id: 'stack', label: 'Vertical stack', state: { mode: 'flex', itemCount: 4, flex: { ...DEFAULT_LAYOUT.flex, direction: 'column', wrap: 'nowrap' }, items: {} } },
  { id: 'cards', label: 'Responsive cards (auto-fit)', state: { mode: 'grid', itemCount: 8, grid: { ...DEFAULT_GRID, columns: 'repeat(auto-fit, minmax(160px, 1fr))' }, items: {} } },
  { id: 'sidebar', label: 'Sidebar + content', state: { mode: 'grid', itemCount: 2, grid: { ...DEFAULT_GRID, columns: '240px 1fr' }, items: {} } },
  { id: 'gallery', label: 'Gallery with a big first item', state: { mode: 'grid', itemCount: 7, grid: { ...DEFAULT_GRID, columns: 'repeat(4, 1fr)', autoFlow: 'row dense' }, items: { 1: { colSpan: 2, rowSpan: 2 } } } },
  {
    id: 'holy-grail',
    label: 'Page: header, sidebar, content, footer',
    state: {
      mode: 'grid',
      items: {},
      grid: {
        ...DEFAULT_GRID,
        placement: 'manual',
        useAreaNames: true,
        colTracks: ['200px', '1fr'],
        rowTracks: ['auto', '1fr', 'auto'],
        areas: [area(1, 'header', 1, 1, 2, 1), area(2, 'sidebar', 1, 2, 1, 1), area(3, 'main', 2, 2, 1, 1), area(4, 'footer', 1, 3, 2, 1)],
      },
    },
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    state: {
      mode: 'grid',
      items: {},
      grid: {
        ...DEFAULT_GRID,
        placement: 'manual',
        useAreaNames: true,
        colTracks: ['1fr', '1fr', '1fr', '1fr'],
        rowTracks: ['auto', '1fr', '1fr'],
        areas: [
          area(1, 'stat1', 1, 1, 1, 1),
          area(2, 'stat2', 2, 1, 1, 1),
          area(3, 'stat3', 3, 1, 1, 1),
          area(4, 'stat4', 4, 1, 1, 1),
          area(5, 'chart', 1, 2, 3, 2),
          area(6, 'list', 4, 2, 1, 2),
        ],
      },
    },
  },
];
