/** Flexbox / CSS Grid layout state and the CSS it produces (used by the Flexbox & Grid Playground). */

export type LayoutMode = 'flex' | 'grid';

export interface FlexSettings {
  direction: 'row' | 'row-reverse' | 'column' | 'column-reverse';
  wrap: 'nowrap' | 'wrap' | 'wrap-reverse';
  justifyContent: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
  alignItems: 'stretch' | 'flex-start' | 'center' | 'flex-end' | 'baseline';
  alignContent: 'normal' | 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'stretch';
}

export interface GridSettings {
  columns: string;
  rows: string;
  autoFlow: 'row' | 'column' | 'row dense' | 'column dense';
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
  itemCount: number;
  flex: FlexSettings;
  grid: GridSettings;
  /** Per-item overrides by 1-based position. */
  items: Record<number, Partial<ItemSettings>>;
}

export const DEFAULT_ITEM: ItemSettings = { grow: 0, shrink: 1, basis: 'auto', order: 0, colSpan: 1, rowSpan: 1, justifySelf: 'auto', alignSelf: 'auto' };

export const DEFAULT_LAYOUT: LayoutState = {
  mode: 'flex',
  selector: '.container',
  rowGap: 16,
  columnGap: 16,
  itemCount: 5,
  flex: { direction: 'row', wrap: 'wrap', justifyContent: 'flex-start', alignItems: 'stretch', alignContent: 'normal' },
  grid: { columns: 'repeat(3, 1fr)', rows: 'auto', autoFlow: 'row', justifyItems: 'stretch', alignItems: 'stretch', justifyContent: 'normal', alignContent: 'normal' },
  items: {},
};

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
    d.push(['grid-template-columns', g.columns.trim() || 'none']);
    if (g.rows.trim() && g.rows.trim() !== 'auto') d.push(['grid-template-rows', g.rows.trim()]);
    if (g.autoFlow !== 'row') d.push(['grid-auto-flow', g.autoFlow]);
    if (g.justifyItems !== 'stretch') d.push(['justify-items', g.justifyItems]);
    if (g.alignItems !== 'stretch') d.push(['align-items', g.alignItems]);
    if (g.justifyContent !== 'normal') d.push(['justify-content', g.justifyContent]);
    if (g.alignContent !== 'normal') d.push(['align-content', g.alignContent]);
  }
  if (s.rowGap === s.columnGap) {
    if (s.rowGap) d.push(['gap', `${s.rowGap}px`]);
  } else d.push(['gap', `${s.rowGap}px ${s.columnGap}px`]);
  return d;
}

/** One item's CSS declarations for the current mode (only what differs from the default). */
export function itemDeclarations(mode: LayoutMode, over: Partial<ItemSettings> | undefined): [string, string][] {
  const it = { ...DEFAULT_ITEM, ...over };
  const d: [string, string][] = [];
  if (mode === 'flex') {
    if (it.grow !== 0 || it.shrink !== 1 || it.basis !== 'auto') d.push(['flex', `${it.grow} ${it.shrink} ${it.basis || 'auto'}`]);
    if (it.order) d.push(['order', String(it.order)]);
    if (it.alignSelf !== 'auto') d.push(['align-self', it.alignSelf.replace(/^(start|end)$/, 'flex-$1')]);
  } else {
    if (it.colSpan > 1) d.push(['grid-column', `span ${it.colSpan}`]);
    if (it.rowSpan > 1) d.push(['grid-row', `span ${it.rowSpan}`]);
    if (it.justifySelf !== 'auto') d.push(['justify-self', it.justifySelf]);
    if (it.alignSelf !== 'auto') d.push(['align-self', it.alignSelf.replace(/^flex-/, '')]);
  }
  return d;
}

const block = (selector: string, decls: [string, string][]) => `${selector} {\n${decls.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`;

export function layoutCss(s: LayoutState): string {
  const sel = s.selector.trim() || '.container';
  const parts = [block(sel, containerDeclarations(s))];
  for (let i = 1; i <= s.itemCount; i++) {
    const d = itemDeclarations(s.mode, s.items[i]);
    if (d.length) parts.push(block(`${sel} > :nth-child(${i})`, d));
  }
  return parts.join('\n\n');
}

export function layoutHtml(s: LayoutState): string {
  const cls = (s.selector.trim() || '.container').replace(/^\./, '');
  const items = Array.from({ length: s.itemCount }, (_, i) => `  <div class="item">${i + 1}</div>`).join('\n');
  return `<div class="${cls}">\n${items}\n</div>`;
}

export interface LayoutPreset {
  id: string;
  label: string;
  state: Partial<LayoutState>;
}

export const LAYOUT_PRESETS: LayoutPreset[] = [
  { id: 'centre', label: 'Centre one thing', state: { mode: 'flex', itemCount: 1, flex: { ...DEFAULT_LAYOUT.flex, justifyContent: 'center', alignItems: 'center' }, items: {} } },
  { id: 'navbar', label: 'Navigation bar', state: { mode: 'flex', itemCount: 4, flex: { ...DEFAULT_LAYOUT.flex, wrap: 'nowrap', alignItems: 'center' }, items: { 1: { grow: 1 } } } },
  { id: 'space-between', label: 'Spread out in a row', state: { mode: 'flex', itemCount: 4, flex: { ...DEFAULT_LAYOUT.flex, wrap: 'nowrap', justifyContent: 'space-between', alignItems: 'center' }, items: {} } },
  { id: 'stack', label: 'Vertical stack', state: { mode: 'flex', itemCount: 4, flex: { ...DEFAULT_LAYOUT.flex, direction: 'column', wrap: 'nowrap' }, items: {} } },
  { id: 'cards', label: 'Responsive cards (auto-fit)', state: { mode: 'grid', itemCount: 8, grid: { ...DEFAULT_LAYOUT.grid, columns: 'repeat(auto-fit, minmax(160px, 1fr))' }, items: {} } },
  { id: 'sidebar', label: 'Sidebar + content', state: { mode: 'grid', itemCount: 2, grid: { ...DEFAULT_LAYOUT.grid, columns: '240px 1fr' }, items: {} } },
  {
    id: 'holy-grail',
    label: 'Header, sidebar, content, footer',
    state: { mode: 'grid', itemCount: 4, grid: { ...DEFAULT_LAYOUT.grid, columns: '200px 1fr', rows: 'auto 1fr auto' }, items: { 1: { colSpan: 2 }, 4: { colSpan: 2 } } },
  },
  { id: 'gallery', label: 'Gallery with a big first item', state: { mode: 'grid', itemCount: 7, grid: { ...DEFAULT_LAYOUT.grid, columns: 'repeat(4, 1fr)', autoFlow: 'row dense' }, items: { 1: { colSpan: 2, rowSpan: 2 } } } },
];
