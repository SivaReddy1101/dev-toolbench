import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { CopyButton } from '../CopyButton';
import {
  DEFAULT_ITEM,
  DEFAULT_LAYOUT,
  LAYOUT_PRESETS,
  containerDeclarations,
  itemDeclarations,
  layoutCss,
  layoutHtml,
  type FlexSettings,
  type GridSettings,
  type ItemSettings,
  type LayoutMode,
  type LayoutState,
} from '../../utils/css-layout';

const STORE = 'dev-toolbench:flex-grid-v1';

type Choice<T extends string> = { value: T; label: string };
const ch = <T extends string>(...v: T[]): Choice<T>[] => v.map((value) => ({ value, label: value }));

const FLEX_FIELDS: { key: keyof FlexSettings; label: string; hint: string; choices: Choice<string>[] }[] = [
  { key: 'direction', label: 'Direction', hint: 'Which way the items flow.', choices: ch('row', 'row-reverse', 'column', 'column-reverse') },
  { key: 'wrap', label: 'Wrap', hint: 'Whether items move to a new line when they run out of room.', choices: ch('nowrap', 'wrap', 'wrap-reverse') },
  { key: 'justifyContent', label: 'Justify content', hint: 'Spacing along the direction of flow.', choices: ch('flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly') },
  { key: 'alignItems', label: 'Align items', hint: 'Position across the flow (up/down for a row).', choices: ch('stretch', 'flex-start', 'center', 'flex-end', 'baseline') },
  { key: 'alignContent', label: 'Align content', hint: 'Spacing between wrapped lines. Only works when wrap is on.', choices: ch('normal', 'flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'stretch') },
];

const GRID_SELECTS: { key: keyof GridSettings; label: string; hint: string; choices: Choice<string>[] }[] = [
  { key: 'autoFlow', label: 'Auto flow', hint: '"dense" fills gaps left by bigger items.', choices: ch('row', 'column', 'row dense', 'column dense') },
  { key: 'justifyItems', label: 'Justify items', hint: 'Position of each item inside its cell, left to right.', choices: ch('stretch', 'start', 'center', 'end') },
  { key: 'alignItems', label: 'Align items', hint: 'Position of each item inside its cell, top to bottom.', choices: ch('stretch', 'start', 'center', 'end') },
  { key: 'justifyContent', label: 'Justify content', hint: 'Moves the whole grid when the columns are narrower than the box.', choices: ch('normal', 'start', 'center', 'end', 'space-between', 'space-around', 'space-evenly') },
  { key: 'alignContent', label: 'Align content', hint: 'Moves the whole grid when the rows are shorter than the box.', choices: ch('normal', 'start', 'center', 'end', 'space-between', 'space-around', 'space-evenly') },
];

const COLUMN_IDEAS = ['repeat(3, 1fr)', 'repeat(4, 1fr)', '1fr 2fr', '240px 1fr', 'repeat(auto-fit, minmax(160px, 1fr))'];

function load(): LayoutState {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) {
      const s = JSON.parse(raw) as Partial<LayoutState>;
      return { ...DEFAULT_LAYOUT, ...s, flex: { ...DEFAULT_LAYOUT.flex, ...s.flex }, grid: { ...DEFAULT_LAYOUT.grid, ...s.grid }, items: s.items ?? {} };
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_LAYOUT;
}

/** Turn "flex-direction" into the React style key "flexDirection". */
const toStyle = (decls: [string, string][]): CSSProperties =>
  Object.fromEntries(decls.map(([k, v]) => [k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()), v])) as CSSProperties;

export default function FlexGridView() {
  const [s, setS] = useState<LayoutState>(load);
  const [selected, setSelected] = useState<number | null>(null);
  const [out, setOut] = useState<'css' | 'html'>('css');

  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(s));
    } catch {
      /* ignore */
    }
  }, [s]);

  const css = useMemo(() => layoutCss(s), [s]);
  const html = useMemo(() => layoutHtml(s), [s]);
  const containerStyle = useMemo(() => toStyle(containerDeclarations(s)), [s]);

  const set = (patch: Partial<LayoutState>) => setS((p) => ({ ...p, ...patch }));
  const setFlex = (k: keyof FlexSettings, v: string) => setS((p) => ({ ...p, flex: { ...p.flex, [k]: v } }));
  const setGrid = (k: keyof GridSettings, v: string) => setS((p) => ({ ...p, grid: { ...p.grid, [k]: v } }));
  const setItem = (i: number, patch: Partial<ItemSettings>) => setS((p) => ({ ...p, items: { ...p.items, [i]: { ...p.items[i], ...patch } } }));
  const resetItem = (i: number) =>
    setS((p) => {
      const items = { ...p.items };
      delete items[i];
      return { ...p, items };
    });

  const sel = selected && selected <= s.itemCount ? selected : null;
  const item: ItemSettings = { ...DEFAULT_ITEM, ...(sel ? s.items[sel] : {}) };
  const isFlex = s.mode === 'flex';

  return (
    <div className="tool-view">
      <section className="options-panel fg-top">
        <div className="seg" role="group" aria-label="Layout type">
          {(['flex', 'grid'] as LayoutMode[]).map((m) => (
            <button key={m} type="button" className={s.mode === m ? 'seg-active' : ''} onClick={() => set({ mode: m })}>
              {m === 'flex' ? 'Flexbox' : 'CSS Grid'}
            </button>
          ))}
        </div>
        <span className="muted fg-modehint">
          {isFlex ? 'Flexbox lays items out in one direction (a row or a column) and wraps them if you allow it.' : 'Grid places items into columns and rows that you define.'}
        </span>
        <div className="fg-presets">
          <span className="option-label">Start from:</span>
          {LAYOUT_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="chip"
              onClick={() => {
                setS({ ...DEFAULT_LAYOUT, selector: s.selector, ...p.state } as LayoutState);
                setSelected(null);
              }}
            >
              {p.label}
            </button>
          ))}
          <button type="button" className="chip" onClick={() => { setS({ ...DEFAULT_LAYOUT, mode: s.mode }); setSelected(null); }}>
            Reset
          </button>
        </div>
      </section>

      <div className="fg-layout">
        <section className="options-panel fg-controls">
          <div className="options-group-title">{isFlex ? 'Flexbox container' : 'Grid container'}</div>

          {isFlex &&
            FLEX_FIELDS.map((f) => {
              const disabled = f.key === 'alignContent' && s.flex.wrap === 'nowrap';
              return (
                <label key={f.key} className="fg-field">
                  <span className="option-label">{f.label}</span>
                  <select className="option-input" value={s.flex[f.key]} disabled={disabled} onChange={(e) => setFlex(f.key, e.target.value)}>
                    {f.choices.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                  <span className="fg-hint">{disabled ? 'Turn on wrap to use this.' : f.hint}</span>
                </label>
              );
            })}

          {!isFlex && (
            <>
              <label className="fg-field">
                <span className="option-label">Columns</span>
                <input className="option-input" value={s.grid.columns} onChange={(e) => setGrid('columns', e.target.value)} spellCheck={false} />
                <span className="fg-hint">
                  Try:{' '}
                  {COLUMN_IDEAS.map((c) => (
                    <button key={c} type="button" className="fg-linkbtn" onClick={() => setGrid('columns', c)}>{c}</button>
                  ))}
                </span>
              </label>
              <label className="fg-field">
                <span className="option-label">Rows</span>
                <input className="option-input" value={s.grid.rows} onChange={(e) => setGrid('rows', e.target.value)} spellCheck={false} placeholder="auto" />
                <span className="fg-hint">Leave as "auto" to let rows size to their content, or e.g. "auto 1fr auto".</span>
              </label>
              {GRID_SELECTS.map((f) => (
                <label key={f.key} className="fg-field">
                  <span className="option-label">{f.label}</span>
                  <select className="option-input" value={s.grid[f.key]} onChange={(e) => setGrid(f.key, e.target.value)}>
                    {f.choices.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                  <span className="fg-hint">{f.hint}</span>
                </label>
              ))}
            </>
          )}

          <div className="fg-row">
            <label className="fg-field">
              <span className="option-label">Row gap</span>
              <input className="option-input" type="number" min={0} max={200} value={s.rowGap} onChange={(e) => set({ rowGap: Math.max(0, Number(e.target.value) || 0) })} />
            </label>
            <label className="fg-field">
              <span className="option-label">Column gap</span>
              <input className="option-input" type="number" min={0} max={200} value={s.columnGap} onChange={(e) => set({ columnGap: Math.max(0, Number(e.target.value) || 0) })} />
            </label>
            <label className="fg-field">
              <span className="option-label">Items</span>
              <input className="option-input" type="number" min={1} max={24} value={s.itemCount} onChange={(e) => set({ itemCount: Math.min(24, Math.max(1, Number(e.target.value) || 1)) })} />
            </label>
          </div>
          <label className="fg-field">
            <span className="option-label">Container class</span>
            <input className="option-input" value={s.selector} onChange={(e) => set({ selector: e.target.value.replace(/[{}]/g, '') })} spellCheck={false} />
          </label>
        </section>

        <section className="options-panel fg-preview-panel">
          <div className="options-group-title">Live preview</div>
          <p className="fg-hint">Click a box to change just that item. Drag the corner of the dashed area to see how the layout responds to a narrower or wider space.</p>
          <div className={`fg-stage fg-${s.mode}`} style={containerStyle}>
            {Array.from({ length: s.itemCount }, (_, i) => {
              const n = i + 1;
              return (
                <button
                  key={n}
                  type="button"
                  className={`fg-item ${sel === n ? 'fg-item-active' : ''} ${s.items[n] ? 'fg-item-custom' : ''}`}
                  style={{ ...toStyle(itemDeclarations(s.mode, s.items[n])), ...(isFlex && !s.items[n]?.basis ? { minWidth: 56 } : {}) }}
                  onClick={() => setSelected(sel === n ? null : n)}
                  aria-pressed={sel === n}
                >
                  {n}
                  {n % 3 === 2 && <small>more text</small>}
                </button>
              );
            })}
          </div>

          {sel && (
            <div className="fg-item-panel">
              <div className="options-group-title">
                Item {sel}
                <button type="button" className="fg-linkbtn" onClick={() => resetItem(sel)}>Reset this item</button>
                <button type="button" className="fg-linkbtn" onClick={() => setSelected(null)}>Close</button>
              </div>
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
                      <input className="option-input" value={item.basis} onChange={(e) => setItem(sel, { basis: e.target.value.replace(/[;{}]/g, '') })} placeholder="auto" />
                    </label>
                    <label className="fg-field">
                      <span className="option-label">Order</span>
                      <input className="option-input" type="number" min={-10} max={10} value={item.order} onChange={(e) => setItem(sel, { order: Number(e.target.value) || 0 })} />
                    </label>
                    <label className="fg-field">
                      <span className="option-label">Align self</span>
                      <select className="option-input" value={item.alignSelf} onChange={(e) => setItem(sel, { alignSelf: e.target.value as ItemSettings['alignSelf'] })}>
                        {['auto', 'flex-start', 'center', 'flex-end', 'stretch', 'baseline'].map((v) => <option key={v}>{v}</option>)}
                      </select>
                    </label>
                  </>
                ) : (
                  <>
                    <label className="fg-field">
                      <span className="option-label">Columns spanned</span>
                      <input className="option-input" type="number" min={1} max={12} value={item.colSpan} onChange={(e) => setItem(sel, { colSpan: Math.min(12, Math.max(1, Number(e.target.value) || 1)) })} />
                    </label>
                    <label className="fg-field">
                      <span className="option-label">Rows spanned</span>
                      <input className="option-input" type="number" min={1} max={12} value={item.rowSpan} onChange={(e) => setItem(sel, { rowSpan: Math.min(12, Math.max(1, Number(e.target.value) || 1)) })} />
                    </label>
                    <label className="fg-field">
                      <span className="option-label">Justify self</span>
                      <select className="option-input" value={item.justifySelf} onChange={(e) => setItem(sel, { justifySelf: e.target.value as ItemSettings['justifySelf'] })}>
                        {['auto', 'start', 'center', 'end', 'stretch'].map((v) => <option key={v}>{v}</option>)}
                      </select>
                    </label>
                    <label className="fg-field">
                      <span className="option-label">Align self</span>
                      <select className="option-input" value={item.alignSelf.replace(/^flex-/, '')} onChange={(e) => setItem(sel, { alignSelf: e.target.value as ItemSettings['alignSelf'] })}>
                        {['auto', 'start', 'center', 'end', 'stretch'].map((v) => <option key={v}>{v}</option>)}
                      </select>
                    </label>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="options-panel">
        <div className="fg-outbar">
          <div className="seg" role="group" aria-label="Output">
            <button type="button" className={out === 'css' ? 'seg-active' : ''} onClick={() => setOut('css')}>CSS</button>
            <button type="button" className={out === 'html' ? 'seg-active' : ''} onClick={() => setOut('html')}>HTML</button>
          </div>
          <CopyButton text={out === 'css' ? css : html} label={`Copy ${out.toUpperCase()}`} primary />
        </div>
        <pre className="fg-code">{out === 'css' ? css : html}</pre>
      </section>
    </div>
  );
}
