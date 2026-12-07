import { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { CopyButton } from './CopyButton';

/**
 * Shows any JSON value as a table, like Postman's "Visualize" or a spreadsheet:
 * arrays of objects become rows and columns; nested objects/arrays open as their own table.
 */

type Json = unknown;
const isObj = (v: Json): v is Record<string, Json> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Rows for a value: an array of objects → each object; an object → key/value rows; a primitive array → one column. */
function toRows(value: Json, flatten: boolean): { columns: string[]; rows: Record<string, Json>[] } {
  const flat = (o: Record<string, Json>, prefix = '', out: Record<string, Json> = {}) => {
    for (const [k, v] of Object.entries(o)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (flatten && isObj(v) && Object.keys(v).length) flat(v, key, out);
      else out[key] = v;
    }
    return out;
  };
  if (Array.isArray(value)) {
    if (value.every((v) => isObj(v))) {
      const rows = (value as Record<string, Json>[]).map((o) => flat(o));
      let columns: string[] = [];
      for (const r of rows) for (const k of Object.keys(r)) if (!columns.includes(k)) columns.push(k);
      // "address": null in one row while others have address.city → no separate, mostly-empty "address" column
      columns = columns.filter((c) => !(columns.some((o) => o.startsWith(c + '.')) && rows.every((r) => r[c] === null || r[c] === undefined)));
      if (flatten) {
        // keep address.city next to address.zip even when the first row had no address
        const order = (c: string) => columns.findIndex((o) => o.split('.')[0] === c.split('.')[0]);
        columns = columns.map((c, i) => ({ c, i })).sort((a, b) => order(a.c) - order(b.c) || a.i - b.i).map((x) => x.c);
      }
      return { columns, rows };
    }
    return { columns: ['value'], rows: value.map((v) => (isObj(v) ? flat(v) : { value: v })) };
  }
  if (isObj(value)) {
    // a single object: if one property holds the main array (e.g. { data: [...] }) the user can drill in
    return { columns: ['key', 'value'], rows: Object.entries(value).map(([key, v]) => ({ key, value: v })) };
  }
  return { columns: ['value'], rows: [{ value }] };
}

function summary(v: Json): string {
  if (Array.isArray(v)) return `[${v.length} item${v.length === 1 ? '' : 's'}]`;
  if (isObj(v)) return `{${Object.keys(v).length} field${Object.keys(v).length === 1 ? '' : 's'}}`;
  return '';
}

const csvCell = (v: Json) => {
  const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Pick the most table-like starting point: the value itself, or its single main array. */
export function mainArrayPath(value: Json): string[] {
  if (Array.isArray(value) || !isObj(value)) return [];
  const arrays = Object.entries(value).filter(([, v]) => Array.isArray(v) && v.length && (v as Json[]).every(isObj));
  return arrays.length === 1 ? [arrays[0][0]] : [];
}

export function JsonTable({ data, initialPath }: { data: Json; initialPath?: string[] }) {
  const [path, setPath] = useState<string[]>(initialPath ?? mainArrayPath(data));
  const [flatten, setFlatten] = useState(true);
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState<{ col: string; dir: 1 | -1 } | null>(null);

  const current = useMemo(() => {
    let v: Json = data;
    for (const p of path) v = Array.isArray(v) ? v[Number(p)] : isObj(v) ? v[p] : undefined;
    return v;
  }, [data, path]);

  const { columns, rows } = useMemo(() => toRows(current, flatten), [current, flatten]);
  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    let list = rows.map((r, i) => ({ r, i }));
    if (q) list = list.filter(({ r }) => JSON.stringify(r).toLowerCase().includes(q));
    if (sort) {
      list = [...list].sort((a, b) => {
        const x = a.r[sort.col];
        const y = b.r[sort.col];
        if (x === y) return 0;
        if (x === undefined || x === null) return 1;
        if (y === undefined || y === null) return -1;
        if (typeof x === 'number' && typeof y === 'number') return (x - y) * sort.dir;
        return String(x).localeCompare(String(y), undefined, { numeric: true }) * sort.dir;
      });
    }
    return list;
  }, [rows, filter, sort]);

  // number columns are right-aligned, header included, so "total" sits above its numbers
  const numeric = useMemo(
    () => new Set(columns.filter((c) => rows.some((r) => typeof r[c] === 'number') && rows.every((r) => r[c] === undefined || r[c] === null || typeof r[c] === 'number'))),
    [columns, rows],
  );
  const csv = [columns.map(csvCell).join(','), ...shown.map(({ r }) => columns.map((c) => csvCell(r[c])).join(','))].join('\n');
  const isArrayView = Array.isArray(current);
  const drill = (rowIndex: number, col: string) => {
    if (isArrayView) {
      const keys = col.split('.');
      setPath([...path, String(rowIndex), ...(flatten ? keys : [col])]);
    } else setPath([...path, String(rows[rowIndex].key)]);
    setSort(null);
    setFilter('');
  };

  return (
    <div className="jt">
      <div className="jt-bar">
        <nav className="jt-crumbs" aria-label="Path">
          <button type="button" onClick={() => setPath([])} className={path.length ? '' : 'is-current'}>root</button>
          {path.map((p, i) => (
            <span key={i}>
              <ChevronRight size={12} />
              <button type="button" onClick={() => setPath(path.slice(0, i + 1))} className={i === path.length - 1 ? 'is-current' : ''}>
                {/^\d+$/.test(p) ? `[${p}]` : p}
              </button>
            </span>
          ))}
        </nav>
        <span className="muted jt-count">
          {shown.length}
          {shown.length !== rows.length ? ` of ${rows.length}` : ''} row{rows.length === 1 ? '' : 's'} · {columns.length} column{columns.length === 1 ? '' : 's'}
        </span>
        <input className="option-input jt-filter" type="search" aria-label="Filter rows" placeholder="Filter rows" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <label className="zpl-inline" title="Show nested fields as their own columns (address.city)">
          <input type="checkbox" checked={flatten} onChange={(e) => setFlatten(e.target.checked)} /> flatten
        </label>
        <CopyButton text={csv} label="Copy CSV" />
      </div>
      <div className="jt-scroll">
        <table className="data-table jt-table">
          <thead>
            <tr>
              <th className="jt-idx">#</th>
              {columns.map((c) => (
                <th key={c} className={numeric.has(c) ? 'jt-num-col' : undefined}>
                  <button type="button" className="th-sort" onClick={() => setSort((s) => ({ col: c, dir: s?.col === c ? (-s.dir as 1 | -1) : 1 }))}>
                    {c} {sort?.col === c ? (sort.dir === 1 ? '▲' : '▼') : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.slice(0, 2000).map(({ r, i }) => (
              <tr key={i}>
                <td className="jt-idx">{isArrayView ? i : ''}</td>
                {columns.map((c) => {
                  const v = r[c];
                  const nested = typeof v === 'object' && v !== null;
                  return (
                    <td key={c} className={`jt-cell jt-${v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v}${numeric.has(c) ? ' jt-num-col' : ''}`}>
                      {nested ? (
                        <button type="button" className="jt-nested" onClick={() => drill(i, c)} title="Open as a table">
                          {summary(v)}
                        </button>
                      ) : v === undefined ? (
                        <span className="jt-missing" title="Not present in this row">—</span>
                      ) : v === null ? (
                        'null'
                      ) : (
                        String(v)
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length > 2000 && <p className="muted" style={{ padding: 8 }}>Showing the first 2,000 rows. Filter to narrow down, or copy all as CSV.</p>}
      </div>
    </div>
  );
}
