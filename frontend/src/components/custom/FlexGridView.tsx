import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import {
  DEFAULT_GRID,
  DEFAULT_ITEM,
  DEFAULT_LAYOUT,
  LAYOUT_PRESETS,
  areaName,
  areaTemplate,
  containerDeclarations,
  effectiveItemDeclarations,
  fitAreas,
  gridAreaLines,
  itemTotal,
  layoutCss,
  layoutHtml,
  layoutTailwind,
  nextAreaId,
  type FlexSettings,
  type GapUnit,
  type GridArea,
  type GridSettings,
  type ItemSettings,
  type LayoutMode,
  type LayoutState,
} from '../../utils/css-layout';

const STORE = 'dev-toolbench:flex-grid-v1';

function load(): LayoutState {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) {
      const s = JSON.parse(raw) as Partial<LayoutState>;
      return { ...DEFAULT_LAYOUT, ...s, flex: { ...DEFAULT_LAYOUT.flex, ...s.flex }, grid: { ...DEFAULT_GRID, ...s.grid }, items: s.items ?? {} };
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_LAYOUT;
}

/** Turn "flex-direction" into the React style key "flexDirection". */
const toStyle = (decls: [string, string][]): CSSProperties =>
  Object.fromEntries(decls.map(([k, v]) => [k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()), v])) as CSSProperties;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

// ---------- Visual pickers: every choice shows a tiny live example of itself ----------

type PickerKey =
  | 'direction'
  | 'wrap'
  | 'flexJustify'
  | 'flexAlign'
  | 'alignContent'
  | 'gridJustifyItems'
  | 'gridAlignItems'
  | 'gridJustifyContent'
  | 'gridAlignContent';

function miniFor(key: PickerKey, v: string): { style: CSSProperties; count: number; cls?: string } {
  switch (key) {
    case 'direction':
      return { style: { display: 'flex', flexDirection: v as CSSProperties['flexDirection'], gap: 2 }, count: 3, cls: 'fg-mini-num' };
    case 'wrap':
      return { style: { display: 'flex', flexWrap: v as CSSProperties['flexWrap'], gap: 2, alignContent: 'flex-start' }, count: 5, cls: 'fg-mini-wide' };
    case 'flexJustify':
      return { style: { display: 'flex', justifyContent: v, gap: v.startsWith('space') ? 0 : 2 }, count: 3 };
    case 'flexAlign':
      return { style: { display: 'flex', alignItems: v, gap: 2 }, count: 3, cls: 'fg-mini-tall' };
    case 'alignContent':
      return { style: { display: 'flex', flexWrap: 'wrap', alignContent: v === 'normal' ? undefined : v, gap: 2 }, count: 6, cls: 'fg-mini-wide fg-mini-short' };
    case 'gridJustifyItems':
      return { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', justifyItems: v, gap: 2 }, count: 4, cls: 'fg-mini-cell' };
    case 'gridAlignItems':
      return { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', alignItems: v, gap: 2 }, count: 4, cls: 'fg-mini-cell fg-mini-cellv' };
    case 'gridJustifyContent':
      return { style: { display: 'grid', gridTemplateColumns: 'repeat(2, 9px)', justifyContent: v, gap: 2 }, count: 4 };
    case 'gridAlignContent':
      return { style: { display: 'grid', gridTemplateRows: 'repeat(2, 7px)', gridTemplateColumns: '1fr 1fr', alignContent: v, gap: 2 }, count: 4, cls: 'fg-mini-short' };
  }
}

function VisualPicker({ label, hint, pickerKey, value, choices, onChange, disabled }: { label: string; hint: string; pickerKey: PickerKey; value: string; choices: string[]; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <div className={`fg-field ${disabled ? 'fg-disabled' : ''}`}>
      <span className="option-label">{label}</span>
      <div className="fg-picks" role="radiogroup" aria-label={label}>
        {choices.map((c) => {
          const m = miniFor(pickerKey, c);
          return (
            <button key={c} type="button" role="radio" aria-checked={value === c} disabled={disabled} className={`fg-pick ${value === c ? 'fg-pick-on' : ''}`} onClick={() => onChange(c)} title={c}>
              <span className={`fg-mini ${m.cls ?? ''}`} style={m.style} aria-hidden="true">
                {Array.from({ length: m.count }, (_, i) => (
                  <i key={i}>{m.cls?.includes('fg-mini-num') ? i + 1 : ''}</i>
                ))}
              </span>
              <span className="fg-pick-label">{c.replace('space-', 'space ').replace('flex-', '')}</span>
            </button>
          );
        })}
      </div>
      <span className="fg-hint">{hint}</span>
    </div>
  );
}

function Counter({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="fg-field">
      <span className="option-label">{label}</span>
      <div className="fg-counter">
        <button type="button" className="btn btn-ghost btn-icon" onClick={() => onChange(clamp(value - 1, min, max))} disabled={value <= min} aria-label={`Fewer ${label.toLowerCase()}`}>
          <Minus size={14} />
        </button>
        <input className="option-input" type="number" min={min} max={max} value={value} onChange={(e) => onChange(clamp(Number(e.target.value) || min, min, max))} aria-label={label} />
        <button type="button" className="btn btn-ghost btn-icon" onClick={() => onChange(clamp(value + 1, min, max))} disabled={value >= max} aria-label={`More ${label.toLowerCase()}`}>
          <Plus size={14} />
        </button>
      </div>
    </div>
  );
}

const SIZE_IDEAS = ['1fr', '2fr', 'auto', '100px', '200px', 'minmax(100px, 1fr)', 'min-content', 'max-content'];

// ---------- Drawn-grid editor ----------

type Drag =
  | { kind: 'draw'; r0: number; c0: number; r1: number; c1: number }
  | { kind: 'move'; id: number; dr: number; dc: number; moved: boolean }
  | { kind: 'resize'; id: number };

function cellAt(x: number, y: number): { r: number; c: number } | null {
  for (const el of document.elementsFromPoint(x, y)) {
    const v = (el as HTMLElement).dataset?.cell;
    if (v) {
      const [r, c] = v.split(',').map(Number);
      return { r, c };
    }
  }
  return null;
}

function GridEditor({
  g,
  gap,
  selected,
  onSelect,
  onChange,
}: {
  g: GridSettings;
  gap: string;
  selected: number | null;
  onSelect: (n: number | null) => void;
  onChange: (patch: Partial<GridSettings>) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const gRef = useRef(g);
  gRef.current = g;
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [tracks, setTracks] = useState<{ cols: { left: number; width: number }[]; rows: { top: number; height: number }[] }>({ cols: [], rows: [] });
  const cols = g.colTracks.length;
  const rows = g.rowTracks.length;

  // Measure where each column and row ended up so the size boxes line up with them.
  const measure = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const sr = stage.getBoundingClientRect();
    const cells = stage.querySelectorAll<HTMLElement>('[data-cell]');
    const colRects: { left: number; width: number }[] = [];
    const rowRects: { top: number; height: number }[] = [];
    cells.forEach((el) => {
      const [r, c] = el.dataset.cell!.split(',').map(Number);
      const b = el.getBoundingClientRect();
      if (r === 1) colRects[c - 1] = { left: b.left - sr.left, width: b.width };
      if (c === 1) rowRects[r - 1] = { top: b.top - sr.top, height: b.height };
    });
    setTracks((prev) => (JSON.stringify(prev) === JSON.stringify({ cols: colRects, rows: rowRects }) ? prev : { cols: colRects, rows: rowRects }));
  }, []);
  useLayoutEffect(measure);
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (stageRef.current) ro.observe(stageRef.current);
    return () => ro.disconnect();
  }, [measure]);

  const setAreas = (areas: GridArea[]) => onChange({ areas });

  useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      const cell = cellAt(e.clientX, e.clientY);
      if (!d || !cell) return;
      const cur = gRef.current;
      if (d.kind === 'draw') {
        const next = { ...d, r1: cell.r, c1: cell.c };
        dragRef.current = next;
        setDrag(next);
      } else if (d.kind === 'move') {
        const a = cur.areas.find((x) => x.id === d.id);
        if (!a) return;
        const row = clamp(cell.r - d.dr, 1, cur.rowTracks.length - a.rowSpan + 1);
        const col = clamp(cell.c - d.dc, 1, cur.colTracks.length - a.colSpan + 1);
        if (row !== a.row || col !== a.col) {
          dragRef.current = { ...d, moved: true };
          setAreas(cur.areas.map((x) => (x.id === d.id ? { ...x, row, col } : x)));
        }
      } else {
        const a = cur.areas.find((x) => x.id === d.id);
        if (!a) return;
        const colSpan = clamp(cell.c - a.col + 1, 1, cur.colTracks.length - a.col + 1);
        const rowSpan = clamp(cell.r - a.row + 1, 1, cur.rowTracks.length - a.row + 1);
        if (colSpan !== a.colSpan || rowSpan !== a.rowSpan) setAreas(cur.areas.map((x) => (x.id === d.id ? { ...x, colSpan, rowSpan } : x)));
      }
    };
    const onUp = () => {
      const d = dragRef.current;
      const cur = gRef.current;
      if (d?.kind === 'draw') {
        const id = nextAreaId(cur.areas);
        const a: GridArea = {
          id,
          name: `item${id}`,
          row: Math.min(d.r0, d.r1),
          col: Math.min(d.c0, d.c1),
          rowSpan: Math.abs(d.r1 - d.r0) + 1,
          colSpan: Math.abs(d.c1 - d.c0) + 1,
        };
        setAreas([...cur.areas, a]);
        onSelect(cur.areas.length + 1);
      } else if (d?.kind === 'move' && !d.moved) {
        const idx = cur.areas.findIndex((x) => x.id === d.id);
        onSelect(idx + 1);
      }
      dragRef.current = null;
      setDrag(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag !== null]);

  const start = (d: Drag) => {
    dragRef.current = d;
    setDrag(d);
  };

  const setTrack = (which: 'colTracks' | 'rowTracks', i: number, v: string) => {
    const t = [...g[which]];
    t[i] = v.replace(/[;{}]/g, '');
    onChange({ [which]: t } as Partial<GridSettings>);
  };

  const stageStyle: CSSProperties = {
    gridTemplateColumns: g.colTracks.map((t) => t.trim() || '1fr').join(' '),
    gridTemplateRows: g.rowTracks.map((t) => t.trim() || '1fr').join(' '),
    gap,
    justifyItems: g.justifyItems,
    alignItems: g.alignItems,
    justifyContent: g.justifyContent,
    alignContent: g.alignContent,
  };

  const ghost = drag?.kind === 'draw' ? { r: Math.min(drag.r0, drag.r1), c: Math.min(drag.c0, drag.c1), rs: Math.abs(drag.r1 - drag.r0) + 1, cs: Math.abs(drag.c1 - drag.c0) + 1 } : null;

  return (
    <div className="fg-ge">
      <div className="fg-ge-corner" />
      <div className="fg-ge-cols">
        {g.colTracks.map((t, i) =>
          tracks.cols[i] ? (
            <input
              key={i}
              className="fg-track"
              style={{ left: tracks.cols[i].left, width: Math.max(44, tracks.cols[i].width) }}
              value={t}
              list="fg-size-ideas"
              onChange={(e) => setTrack('colTracks', i, e.target.value)}
              aria-label={`Column ${i + 1} size`}
              title={`Column ${i + 1} size`}
            />
          ) : null,
        )}
      </div>
      <div className="fg-ge-rows">
        {g.rowTracks.map((t, i) =>
          tracks.rows[i] ? (
            <input
              key={i}
              className="fg-track"
              style={{ top: tracks.rows[i].top + Math.max(0, tracks.rows[i].height / 2 - 14) }}
              value={t}
              list="fg-size-ideas"
              onChange={(e) => setTrack('rowTracks', i, e.target.value)}
              aria-label={`Row ${i + 1} size`}
              title={`Row ${i + 1} size`}
            />
          ) : null,
        )}
      </div>
      <div ref={stageRef} className={`fg-ge-stage ${drag ? 'fg-dragging' : ''}`} style={stageStyle}>
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => (
            <div
              key={`${r},${c}`}
              className="fg-cell"
              data-cell={`${r + 1},${c + 1}`}
              style={{ gridArea: `${r + 1} / ${c + 1} / ${r + 2} / ${c + 2}` }}
              onPointerDown={(e) => {
                e.preventDefault();
                start({ kind: 'draw', r0: r + 1, c0: c + 1, r1: r + 1, c1: c + 1 });
              }}
              title="Click to add an item here, or drag across cells to draw a bigger one"
            >
              <Plus size={14} />
            </div>
          )),
        )}
        {ghost && <div className="fg-ghost" style={{ gridArea: `${ghost.r} / ${ghost.c} / ${ghost.r + ghost.rs} / ${ghost.c + ghost.cs}` }} />}
        {g.areas.map((a, i) => (
          <div
            key={a.id}
            className={`fg-area ${selected === i + 1 ? 'fg-area-on' : ''}`}
            style={{ gridArea: gridAreaLines(a), ['--n' as string]: i } as CSSProperties}
            onPointerDown={(e) => {
              e.preventDefault();
              const cell = cellAt(e.clientX, e.clientY) ?? { r: a.row, c: a.col };
              start({ kind: 'move', id: a.id, dr: cell.r - a.row, dc: cell.c - a.col, moved: false });
            }}
          >
            <span className="fg-area-name">{areaName(a)}</span>
            <span className="fg-area-size">
              {a.colSpan}×{a.rowSpan}
            </span>
            <button
              type="button"
              className="fg-area-del"
              aria-label={`Delete ${areaName(a)}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                setAreas(g.areas.filter((x) => x.id !== a.id));
                onSelect(null);
              }}
            >
              <X size={12} />
            </button>
            <span
              className="fg-area-handle"
              title="Drag to resize"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                start({ kind: 'resize', id: a.id });
              }}
            />
          </div>
        ))}
      </div>
      <datalist id="fg-size-ideas">
        {SIZE_IDEAS.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
    </div>
  );
}

// ---------- Main view ----------

const FLEX_PICKERS: { key: keyof FlexSettings; picker: PickerKey; label: string; hint: string; choices: string[] }[] = [
  { key: 'direction', picker: 'direction', label: 'Direction', hint: 'Which way the items flow.', choices: ['row', 'row-reverse', 'column', 'column-reverse'] },
  { key: 'wrap', picker: 'wrap', label: 'Wrap', hint: 'Whether items move to a new line when they run out of room.', choices: ['nowrap', 'wrap', 'wrap-reverse'] },
  { key: 'justifyContent', picker: 'flexJustify', label: 'Justify content', hint: 'Spacing along the direction of flow.', choices: ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'] },
  { key: 'alignItems', picker: 'flexAlign', label: 'Align items', hint: 'Position across the flow (up/down for a row).', choices: ['stretch', 'flex-start', 'center', 'flex-end', 'baseline'] },
  { key: 'alignContent', picker: 'alignContent', label: 'Align content', hint: 'Spacing between wrapped lines.', choices: ['normal', 'flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'stretch'] },
];

const GRID_PICKERS: { key: keyof GridSettings; picker: PickerKey; label: string; hint: string; choices: string[] }[] = [
  { key: 'justifyItems', picker: 'gridJustifyItems', label: 'Justify items', hint: 'Position of each item inside its cell, left to right.', choices: ['stretch', 'start', 'center', 'end'] },
  { key: 'alignItems', picker: 'gridAlignItems', label: 'Align items', hint: 'Position of each item inside its cell, top to bottom.', choices: ['stretch', 'start', 'center', 'end'] },
  { key: 'justifyContent', picker: 'gridJustifyContent', label: 'Justify content', hint: 'Moves the whole grid when the columns are narrower than the box.', choices: ['normal', 'start', 'center', 'end', 'space-between', 'space-around', 'space-evenly'] },
  { key: 'alignContent', picker: 'gridAlignContent', label: 'Align content', hint: 'Moves the whole grid when the rows are shorter than the box.', choices: ['normal', 'start', 'center', 'end', 'space-between', 'space-around', 'space-evenly'] },
];

const COLUMN_IDEAS = ['repeat(3, 1fr)', 'repeat(4, 1fr)', '1fr 2fr', '240px 1fr', 'repeat(auto-fit, minmax(160px, 1fr))'];

type OutTab = 'css' | 'html' | 'tailwind';

export default function FlexGridView() {
  const [s, setS] = useState<LayoutState>(load);
  const [selected, setSelected] = useState<number | null>(null);
  const [out, setOut] = useState<OutTab>('css');

  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(s));
    } catch {
      /* ignore */
    }
  }, [s]);

  const css = useMemo(() => layoutCss(s), [s]);
  const html = useMemo(() => layoutHtml(s), [s]);
  const tailwind = useMemo(() => layoutTailwind(s), [s]);
  const containerStyle = useMemo(() => toStyle(containerDeclarations(s).filter(([k]) => k !== 'grid-template-areas')), [s]);

  const isFlex = s.mode === 'flex';
  const manual = !isFlex && s.grid.placement === 'manual';
  const total = itemTotal(s);
  const gapCss = (n: number) => (n ? `${n}${s.gapUnit ?? 'px'}` : '0');

  const set = (patch: Partial<LayoutState>) => setS((p) => ({ ...p, ...patch }));
  const setFlex = (k: keyof FlexSettings, v: string) => setS((p) => ({ ...p, flex: { ...p.flex, [k]: v } }));
  const setGrid = (patch: Partial<GridSettings>) => setS((p) => ({ ...p, grid: { ...p.grid, ...patch } }));
  const setItem = (i: number, patch: Partial<ItemSettings>) => setS((p) => ({ ...p, items: { ...p.items, [i]: { ...p.items[i], ...patch } } }));
  const resetItem = (i: number) =>
    setS((p) => {
      const items = { ...p.items };
      delete items[i];
      return { ...p, items };
    });
  const setTrackCount = (which: 'colTracks' | 'rowTracks', n: number) =>
    setS((p) => {
      const t = p.grid[which].slice(0, n);
      while (t.length < n) t.push('1fr');
      const g = { ...p.grid, [which]: t };
      return { ...p, grid: { ...g, areas: fitAreas(g.areas, g.colTracks.length, g.rowTracks.length) } };
    });
  const fillCells = () =>
    setGrid({
      areas: s.grid.rowTracks.flatMap((_, r) => s.grid.colTracks.map((__, c) => ({ id: r * s.grid.colTracks.length + c + 1, name: `item${r * s.grid.colTracks.length + c + 1}`, row: r + 1, col: c + 1, colSpan: 1, rowSpan: 1 }))),
    });
  const updateArea = (idx: number, patch: Partial<GridArea>) =>
    setGrid({
      areas: s.grid.areas.map((a, i) => {
        if (i !== idx) return a;
        const n = { ...a, ...patch };
        n.col = clamp(n.col, 1, s.grid.colTracks.length);
        n.row = clamp(n.row, 1, s.grid.rowTracks.length);
        n.colSpan = clamp(n.colSpan, 1, s.grid.colTracks.length - n.col + 1);
        n.rowSpan = clamp(n.rowSpan, 1, s.grid.rowTracks.length - n.row + 1);
        return n;
      }),
    });

  // 0 = every item, 1..n = one item
  const sel = selected !== null && selected <= total ? selected : null;
  const item: ItemSettings = { ...DEFAULT_ITEM, ...(sel ? s.items[0] : {}), ...(sel !== null ? s.items[sel] : {}) };
  const selArea = manual && sel ? s.grid.areas[sel - 1] : undefined;
  const namesBlocked = manual && s.grid.useAreaNames && s.grid.areas.length > 0 && areaTemplate(s.grid) === null;

  const outText = out === 'css' ? css : out === 'html' ? html : tailwind;

  let itemPanel: ReactNode = null;
  if (sel !== null) {
    itemPanel = (
      <div className="fg-item-panel">
        <div className="options-group-title">
          {sel === 0 ? 'All items' : selArea ? `Item “${areaName(selArea)}”` : `Item ${sel}`}
          <button type="button" className="fg-linkbtn" onClick={() => resetItem(sel)}>
            {sel === 0 ? 'Remove this rule' : 'Reset alignment'}
          </button>
          {selArea && (
            <button
              type="button"
              className="fg-linkbtn"
              onClick={() => {
                setGrid({ areas: s.grid.areas.filter((a) => a.id !== selArea.id) });
                setSelected(null);
              }}
            >
              Delete item
            </button>
          )}
          <button type="button" className="fg-linkbtn" onClick={() => setSelected(null)}>
            Close
          </button>
        </div>
        <p className="fg-hint">
          {sel === 0
            ? `Written as one rule for every child${manual ? '' : ' (".item")'}.${isFlex ? ' Tip: grow 1 with basis 0% gives equal-width columns.' : ''}`
            : selArea
              ? 'Its place on the grid, as line numbers. You can also drag it or its corner on the grid.'
              : 'Written as a rule for this position only (:nth-child), on top of the all-items rule.'}
        </p>
        {selArea && (
          <div className="fg-row">
            <label className="fg-field">
              <span className="option-label">Name (class)</span>
              <input className="option-input" value={selArea.name} onChange={(e) => updateArea(sel - 1, { name: e.target.value })} spellCheck={false} />
            </label>
            <label className="fg-field">
              <span className="option-label">Column</span>
              <input className="option-input" type="number" min={1} value={selArea.col} onChange={(e) => updateArea(sel - 1, { col: Number(e.target.value) || 1 })} />
            </label>
            <label className="fg-field">
              <span className="option-label">Row</span>
              <input className="option-input" type="number" min={1} value={selArea.row} onChange={(e) => updateArea(sel - 1, { row: Number(e.target.value) || 1 })} />
            </label>
            <label className="fg-field">
              <span className="option-label">Columns wide</span>
              <input className="option-input" type="number" min={1} value={selArea.colSpan} onChange={(e) => updateArea(sel - 1, { colSpan: Number(e.target.value) || 1 })} />
            </label>
            <label className="fg-field">
              <span className="option-label">Rows tall</span>
              <input className="option-input" type="number" min={1} value={selArea.rowSpan} onChange={(e) => updateArea(sel - 1, { rowSpan: Number(e.target.value) || 1 })} />
            </label>
          </div>
        )}
        <div className="fg-row">
          {isFlex ? (
            <>
              <label className="fg-field">
                <span className="option-label">Grow</span>
                <input className="option-input" type="number" min={0} max={10} value={item.grow} onChange={(e) => setItem(sel, { grow: Math.max(0, Number(e.target.value) || 0) })} />
              </label>
              <label className="fg-field">
                <span className="option-label">Shrink</span>
                <input className="option-input" type="number" min={0} max={10} value={item.shrink} onChange={(e) => setItem(sel, { shrink: Math.max(0, Number(e.target.value) || 0) })} />
              </label>
              <label className="fg-field">
                <span className="option-label">Basis</span>
                <input className="option-input" value={item.basis} list="fg-basis-ideas" onChange={(e) => setItem(sel, { basis: e.target.value.replace(/[;{}]/g, '') })} placeholder="auto" />
                <datalist id="fg-basis-ideas">
                  {['auto', '0%', '0', '100px', '200px', '25%', '50%', '100%'].map((v) => (
                    <option key={v} value={v} />
                  ))}
                </datalist>
              </label>
              <label className="fg-field">
                <span className="option-label">Order</span>
                <input className="option-input" type="number" min={-10} max={10} value={item.order} onChange={(e) => setItem(sel, { order: Number(e.target.value) || 0 })} />
              </label>
              <label className="fg-field">
                <span className="option-label">Align self</span>
                <select className="option-input" value={item.alignSelf} onChange={(e) => setItem(sel, { alignSelf: e.target.value as ItemSettings['alignSelf'] })}>
                  {['auto', 'flex-start', 'center', 'flex-end', 'stretch', 'baseline'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            </>
          ) : (
            <>
              {!manual && (
                <>
                  <label className="fg-field">
                    <span className="option-label">Columns spanned</span>
                    <input className="option-input" type="number" min={1} max={12} value={item.colSpan} onChange={(e) => setItem(sel, { colSpan: clamp(Number(e.target.value) || 1, 1, 12) })} />
                  </label>
                  <label className="fg-field">
                    <span className="option-label">Rows spanned</span>
                    <input className="option-input" type="number" min={1} max={12} value={item.rowSpan} onChange={(e) => setItem(sel, { rowSpan: clamp(Number(e.target.value) || 1, 1, 12) })} />
                  </label>
                </>
              )}
              <label className="fg-field">
                <span className="option-label">Justify self</span>
                <select className="option-input" value={item.justifySelf} onChange={(e) => setItem(sel, { justifySelf: e.target.value as ItemSettings['justifySelf'] })}>
                  {['auto', 'start', 'center', 'end', 'stretch'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <label className="fg-field">
                <span className="option-label">Align self</span>
                <select className="option-input" value={item.alignSelf.replace(/^flex-/, '')} onChange={(e) => setItem(sel, { alignSelf: e.target.value as ItemSettings['alignSelf'] })}>
                  {['auto', 'start', 'center', 'end', 'stretch'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="tool-view">
      <section className="options-panel fg-top">
        <div className="fg-modes">
          <div className="seg" role="group" aria-label="Layout type">
            {(['flex', 'grid'] as LayoutMode[]).map((m) => (
              <button key={m} type="button" className={s.mode === m ? 'seg-active' : ''} onClick={() => { set({ mode: m }); setSelected(null); }}>
                {m === 'flex' ? 'Flexbox' : 'CSS Grid'}
              </button>
            ))}
          </div>
          {!isFlex && (
            <div className="seg" role="group" aria-label="How items are placed">
              <button type="button" className={manual ? 'seg-active' : ''} onClick={() => { setGrid({ placement: 'manual' }); setSelected(null); }}>
                Draw items on the grid
              </button>
              <button type="button" className={!manual ? 'seg-active' : ''} onClick={() => { setGrid({ placement: 'auto' }); setSelected(null); }}>
                Items flow in order
              </button>
            </div>
          )}
        </div>
        <span className="muted fg-modehint">
          {isFlex
            ? 'Flexbox lays items out in one direction (a row or a column) and wraps them if you allow it.'
            : manual
              ? 'Set the number and size of columns and rows, then click a + to add an item or drag across cells to draw one. Drag an item to move it; drag its corner to resize it.'
              : 'Items fill the columns one after another; good for lists of cards where the number of items changes.'}
        </span>
        <div className="fg-presets">
          <span className="option-label">Start from:</span>
          {LAYOUT_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="chip"
              onClick={() => {
                setS({ ...DEFAULT_LAYOUT, selector: s.selector, gapUnit: s.gapUnit, ...p.state } as LayoutState);
                setSelected(null);
              }}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            className="chip"
            onClick={() => {
              setS({ ...DEFAULT_LAYOUT, mode: s.mode, grid: { ...DEFAULT_GRID, placement: s.grid.placement } });
              setSelected(null);
            }}
          >
            Reset
          </button>
        </div>
      </section>

      <div className="fg-layout">
        <section className="options-panel fg-controls">
          <div className="options-group-title">{isFlex ? 'Flexbox container' : 'Grid container'}</div>

          {isFlex &&
            FLEX_PICKERS.map((f) => {
              const disabled = f.key === 'alignContent' && s.flex.wrap === 'nowrap';
              return (
                <VisualPicker
                  key={f.key}
                  label={f.label}
                  hint={disabled ? 'Turn on wrap to use this.' : f.hint}
                  pickerKey={f.picker}
                  value={s.flex[f.key]}
                  choices={f.choices}
                  disabled={disabled}
                  onChange={(v) => setFlex(f.key, v)}
                />
              );
            })}

          {manual && (
            <>
              <div className="fg-row">
                <Counter label="Columns" value={s.grid.colTracks.length} min={1} max={12} onChange={(n) => setTrackCount('colTracks', n)} />
                <Counter label="Rows" value={s.grid.rowTracks.length} min={1} max={12} onChange={(n) => setTrackCount('rowTracks', n)} />
              </div>
              <span className="fg-hint">Type each column’s and row’s size in the boxes beside the grid (1fr, 200px, auto, minmax(…)).</span>
              <div className="fg-presets">
                <button type="button" className="chip" onClick={fillCells}>
                  One item in every cell
                </button>
                <button type="button" className="chip" onClick={() => { setGrid({ areas: [] }); setSelected(null); }} disabled={!s.grid.areas.length}>
                  Remove all items
                </button>
              </div>
              <label className="fg-check">
                <input type="checkbox" checked={s.grid.useAreaNames} onChange={(e) => setGrid({ useAreaNames: e.target.checked })} />
                <span>Write named areas (grid-template-areas) instead of line numbers</span>
              </label>
              {namesBlocked && <span className="fg-warn">Named areas need every item to have its own name and no two items to overlap, so line numbers are written for now.</span>}
            </>
          )}

          {!isFlex && !manual && (
            <>
              <label className="fg-field">
                <span className="option-label">Columns</span>
                <input className="option-input" value={s.grid.columns} onChange={(e) => setGrid({ columns: e.target.value.replace(/[;{}]/g, '') })} spellCheck={false} />
                <span className="fg-hint">
                  Try:{' '}
                  {COLUMN_IDEAS.map((c) => (
                    <button key={c} type="button" className="fg-linkbtn" onClick={() => setGrid({ columns: c })}>
                      {c}
                    </button>
                  ))}
                </span>
              </label>
              <label className="fg-field">
                <span className="option-label">Rows</span>
                <input className="option-input" value={s.grid.rows} onChange={(e) => setGrid({ rows: e.target.value.replace(/[;{}]/g, '') })} spellCheck={false} placeholder="auto" />
                <span className="fg-hint">Leave as "auto" to let rows size to their content, or e.g. "auto 1fr auto".</span>
              </label>
              <label className="fg-field">
                <span className="option-label">Auto flow</span>
                <select className="option-input" value={s.grid.autoFlow} onChange={(e) => setGrid({ autoFlow: e.target.value as GridSettings['autoFlow'] })}>
                  {['row', 'column', 'row dense', 'column dense'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
                <span className="fg-hint">"dense" fills gaps left by bigger items.</span>
              </label>
            </>
          )}

          {!isFlex &&
            GRID_PICKERS.map((f) => (
              <VisualPicker key={f.key} label={f.label} hint={f.hint} pickerKey={f.picker} value={String(s.grid[f.key])} choices={f.choices} onChange={(v) => setGrid({ [f.key]: v } as Partial<GridSettings>)} />
            ))}

          <div className="fg-row">
            <label className="fg-field">
              <span className="option-label">Row gap</span>
              <input className="option-input" type="number" min={0} max={200} step={s.gapUnit === 'px' || !s.gapUnit ? 1 : 0.25} value={s.rowGap} onChange={(e) => set({ rowGap: Math.max(0, Number(e.target.value) || 0) })} />
            </label>
            <label className="fg-field">
              <span className="option-label">Column gap</span>
              <input className="option-input" type="number" min={0} max={200} step={s.gapUnit === 'px' || !s.gapUnit ? 1 : 0.25} value={s.columnGap} onChange={(e) => set({ columnGap: Math.max(0, Number(e.target.value) || 0) })} />
            </label>
            <label className="fg-field">
              <span className="option-label">Gap unit</span>
              <select className="option-input" value={s.gapUnit ?? 'px'} onChange={(e) => set({ gapUnit: e.target.value as GapUnit })}>
                {['px', 'rem', 'em', '%'].map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </label>
          </div>
          {!manual && <Counter label="Items" value={s.itemCount} min={1} max={24} onChange={(n) => set({ itemCount: n })} />}
          <label className="fg-field">
            <span className="option-label">Container class</span>
            <input className="option-input" value={s.selector} onChange={(e) => set({ selector: e.target.value.replace(/[{}]/g, '') })} spellCheck={false} />
          </label>
        </section>

        <section className="options-panel fg-preview-panel">
          <div className="options-group-title">{manual ? 'Grid editor' : 'Live preview'}</div>
          <div className="fg-outbar">
            <button type="button" className={`chip ${sel === 0 ? 'chip-active' : ''}`} onClick={() => setSelected(sel === 0 ? null : 0)}>
              Settings for all items{s.items[0] ? ' (on)' : ''}
            </button>
            {!manual && (
              <span className="fg-counter fg-counter-inline">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => set({ itemCount: clamp(s.itemCount - 1, 1, 24) })} disabled={s.itemCount <= 1}>
                  <Minus size={13} /> Item
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => set({ itemCount: clamp(s.itemCount + 1, 1, 24) })} disabled={s.itemCount >= 24}>
                  <Plus size={13} /> Item
                </button>
              </span>
            )}
          </div>

          {manual ? (
            <GridEditor g={s.grid} gap={`${gapCss(s.rowGap)} ${gapCss(s.columnGap)}`} selected={sel} onSelect={setSelected} onChange={setGrid} />
          ) : (
            <>
              <p className="fg-hint">Click a box to change just that item. Drag the corner of the dashed area to see how the layout responds to a narrower or wider space.</p>
              <div className={`fg-stage fg-${s.mode}`} style={containerStyle}>
                {Array.from({ length: s.itemCount }, (_, i) => {
                  const n = i + 1;
                  return (
                    <button
                      key={n}
                      type="button"
                      className={`fg-item ${sel === n ? 'fg-item-active' : ''} ${s.items[n] ? 'fg-item-custom' : ''}`}
                      style={{ ...toStyle(effectiveItemDeclarations(s, n)), ...(isFlex && !s.items[n]?.basis && !s.items[0]?.basis ? { minWidth: 56 } : {}) }}
                      onClick={() => setSelected(sel === n ? null : n)}
                      aria-pressed={sel === n}
                    >
                      {n}
                      {n % 3 === 2 && <small>more text</small>}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {itemPanel}
        </section>
      </div>

      <section className="options-panel fg-output">
        <div className="fg-outbar">
          <div className="seg" role="group" aria-label="Output">
            {(
              [
                ['css', 'CSS'],
                ['html', 'HTML'],
                ['tailwind', 'Tailwind'],
              ] as [OutTab, string][]
            ).map(([k, l]) => (
              <button key={k} type="button" className={out === k ? 'seg-active' : ''} onClick={() => setOut(k)}>
                {l}
              </button>
            ))}
          </div>
          <CopyButton text={outText} label={`Copy ${out === 'tailwind' ? 'Tailwind HTML' : out.toUpperCase()}`} primary />
        </div>
        {out === 'tailwind' && <p className="fg-hint">The same layout as Tailwind CSS classes. Values Tailwind has no class for are written as [arbitrary values].</p>}
        <pre className="fg-code">{outText}</pre>
      </section>
    </div>
  );
}
