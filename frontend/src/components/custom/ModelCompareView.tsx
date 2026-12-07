import { useEffect, useMemo, useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { AI_MODELS, LAST_CHECKED, type AiModel } from '../../data/ai-models';

const KEY = 'dev-toolbench:ai-models';
type SortKey = keyof AiModel | 'cost';

const load = (): AiModel[] => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (Array.isArray(saved)) return saved;
  } catch {
    // ignore
  }
  return AI_MODELS;
};

const fmtTokens = (n: number) => (n >= 1_000_000 ? `${n / 1_000_000}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));

export default function ModelCompareView() {
  const [models, setModels] = useState<AiModel[]>(load);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'cost', dir: 1 });
  const [inTok, setInTok] = useState(10_000);
  const [outTok, setOutTok] = useState(1_000);
  const [calls, setCalls] = useState(1_000);
  const [filter, setFilter] = useState('');
  const edited = models !== AI_MODELS;

  useEffect(() => {
    if (models === AI_MODELS) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(models));
  }, [models]);

  const cost = (m: AiModel) => ((inTok * m.inputPer1M + outTok * m.outputPer1M) / 1_000_000) * calls;

  const rows = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const list = models.map((m, i) => ({ m, i })).filter(({ m }) => !q || `${m.provider} ${m.name} ${m.notes}`.toLowerCase().includes(q));
    return list.sort((a, b) => {
      const av = sort.key === 'cost' ? cost(a.m) : a.m[sort.key];
      const bv = sort.key === 'cost' ? cost(b.m) : b.m[sort.key];
      return (typeof av === 'string' ? av.localeCompare(String(bv)) : Number(av) - Number(bv)) * sort.dir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [models, sort, filter, inTok, outTok, calls]);

  const cheapest = rows.length ? Math.min(...rows.map(({ m }) => cost(m))) : 0;
  const update = (i: number, patch: Partial<AiModel>) => setModels((ms) => ms.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  const head = (key: SortKey, label: string) => (
    <th>
      <button type="button" className="th-sort" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (-s.dir as 1 | -1) : 1 }))}>
        {label} {sort.key === key ? (sort.dir === 1 ? '▲' : '▼') : ''}
      </button>
    </th>
  );
  const NUM_LABELS = { context: 'Context window', maxOutput: 'Max output tokens', inputPer1M: 'Input price per 1M tokens', outputPer1M: 'Output price per 1M tokens' };
  const num = (i: number, key: 'context' | 'maxOutput' | 'inputPer1M' | 'outputPer1M', value: number, step = 'any') => (
    <input className="option-input mc-num" type="number" min={0} step={step} value={value} aria-label={`${NUM_LABELS[key]}, ${models[i]?.name || `row ${i + 1}`}`} onChange={(e) => update(i, { [key]: Number(e.target.value) } as Partial<AiModel>)} />
  );

  const csv = ['provider,name,context,max_output,input_per_1m,output_per_1m,vision,notes', ...models.map((m) => [m.provider, m.name, m.context, m.maxOutput, m.inputPer1M, m.outputPer1M, m.vision, `"${m.notes.replace(/"/g, '""')}"`].join(','))].join('\n');

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        <label className="zpl-inline">Input tokens <input className="option-input mc-num" type="number" min={0} aria-label="Input tokens" value={inTok} onChange={(e) => setInTok(Number(e.target.value))} /></label>
        <label className="zpl-inline">Output tokens <input className="option-input mc-num" type="number" min={0} aria-label="Output tokens" value={outTok} onChange={(e) => setOutTok(Number(e.target.value))} /></label>
        <label className="zpl-inline">× calls <input className="option-input mc-num" type="number" min={1} aria-label="Number of calls" value={calls} onChange={(e) => setCalls(Number(e.target.value))} /></label>
        <input className="option-input" style={{ maxWidth: 200 }} type="search" aria-label="Filter models" placeholder="Filter models" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <span style={{ flex: 1 }} />
        <CopyButton text={csv} label="Copy CSV" />
        <CopyButton text={JSON.stringify(models, null, 2)} label="Copy JSON" />
      </section>
      <p className={edited ? 'badge' : 'muted'} style={{ margin: 0, fontSize: 12.5, width: 'fit-content' }}>
        {edited ? 'Showing your edited prices (saved in this browser).' : `Built-in prices last checked ${LAST_CHECKED}. They change often: check the providers’ pricing pages and edit any cell.`}
      </p>
      <section className="size-table-card" style={{ overflowX: 'auto' }}>
        <table className="data-table mc-table">
          <thead>
            <tr>
              {head('provider', 'Provider')}
              {head('name', 'Model')}
              {head('context', 'Context')}
              {head('maxOutput', 'Max output')}
              {head('inputPer1M', 'Input $/1M')}
              {head('outputPer1M', 'Output $/1M')}
              {head('cost', 'Cost of this workload')}
              <th>Images</th>
              <th>Notes</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ m, i }) => (
              <tr key={i}>
                <td><input className="option-input" aria-label={`Provider, row ${i + 1}`} value={m.provider} onChange={(e) => update(i, { provider: e.target.value })} /></td>
                <td><input className="option-input" aria-label={`Model name, row ${i + 1}`} value={m.name} onChange={(e) => update(i, { name: e.target.value })} /></td>
                <td title={fmtTokens(m.context)}>{num(i, 'context', m.context, '1000')}</td>
                <td title={fmtTokens(m.maxOutput)}>{num(i, 'maxOutput', m.maxOutput, '1000')}</td>
                <td>{num(i, 'inputPer1M', m.inputPer1M)}</td>
                <td>{num(i, 'outputPer1M', m.outputPer1M)}</td>
                <td className="num">
                  <strong className={cost(m) === cheapest ? 'mc-best' : ''}>${cost(m) < 1 ? cost(m).toFixed(4) : cost(m).toFixed(2)}</strong>
                  {inTok > m.context && <div className="inline-error" style={{ fontSize: 11 }}>input exceeds context</div>}
                </td>
                <td><input type="checkbox" checked={m.vision} onChange={(e) => update(i, { vision: e.target.checked })} aria-label="Accepts images" /></td>
                <td><input className="option-input" aria-label={`Notes, ${m.name || `row ${i + 1}`}`} value={m.notes} onChange={(e) => update(i, { notes: e.target.value })} /></td>
                <td>
                  <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label="Remove model" onClick={() => setModels((ms) => ms.filter((_, j) => j !== i))}>
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="zpl-toolbar" style={{ padding: 10 }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModels((ms) => [...ms, { provider: '', name: 'New model', context: 128_000, maxOutput: 8_192, inputPer1M: 0, outputPer1M: 0, vision: false, notes: '' }])}>
            <Plus size={14} /> Add model
          </button>
          {edited && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModels(AI_MODELS)}>
              <RotateCcw size={14} /> Reset to built-in list
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
