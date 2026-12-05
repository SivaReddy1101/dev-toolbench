import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, Plus, Trash2, Wand2, Blocks as BlocksIcon, XCircle } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import {
  BLOCK_KINDS,
  REPEAT_KINDS,
  buildPattern,
  describe,
  findMatches,
  flagsFor,
  inferFromExamples,
  newBlock,
  snippets,
  type Anchor,
  type Block,
  type BlockKind,
  type Candidate,
  type RepeatKind,
} from '../../utils/regex-gen';

const KEY = 'dev-toolbench:regex-generator-v1';

type Tab = 'examples' | 'builder';

interface Saved {
  tab: Tab;
  anchor: Anchor;
  ignoreCase: boolean;
  yes: string;
  no: string;
  blocks: Block[];
  test: string;
}

const START: Saved = {
  tab: 'examples',
  anchor: 'whole',
  ignoreCase: false,
  yes: 'INV-2024-001\nINV-2023-117\nINV-2025-042',
  no: 'INV-24-001\ninv-2024-001',
  blocks: [
    newBlock('text', { value: 'INV-' }),
    newBlock('digit', { repeat: { kind: 'exactly', min: 4 }, capture: true, name: 'year' }),
    newBlock('text', { value: '-' }),
    newBlock('digit', { repeat: { kind: 'exactly', min: 3 } }),
  ],
  test: 'INV-2024-001\nINV-24-001\nINV-2025-042',
};

function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (s && Array.isArray(s.blocks)) return { ...START, ...s, blocks: s.blocks.map(fresh) };
  } catch {
    /* ignore */
  }
  return START;
}

// a copy with a new id (ids are only for React keys)
const fresh = (b: Block): Block => ({ ...b, repeat: { ...b.repeat }, id: newBlock(b.kind).id });
const lines = (s: string) => s.split(/\r?\n/).filter((l) => l.length);
const hasTopLevelAlt = (p: string) => {
  let depth = 0;
  let cls = false;
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === '\\') i++;
    else if (cls) cls = c !== ']';
    else if (c === '[') cls = true;
    else if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === '|' && depth === 0) return true;
  }
  return false;
};
const anchored = (body: string, anchor: Anchor) => (anchor === 'find' ? body : `^${hasTopLevelAlt(body) ? `(?:${body})` : body}$`);
const VALUE_KINDS: BlockKind[] = ['text', 'oneOf', 'noneOf', 'choice'];
const QUICK: BlockKind[] = ['digit', 'letter', 'text', 'oneOf', 'space', 'choice', 'any'];

export default function RegexGeneratorView() {
  const [s, setS] = useState<Saved>(load);
  const [picked, setPicked] = useState<string | null>(null);
  const [lang, setLang] = useState('JavaScript');
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(s)), [s]);
  const set = (patch: Partial<Saved>) => setS((x) => ({ ...x, ...patch }));

  const yes = lines(s.yes);
  const no = lines(s.no);
  const candidates = useMemo(() => inferFromExamples(yes, no, s.ignoreCase), [s.yes, s.no, s.ignoreCase]); // eslint-disable-line react-hooks/exhaustive-deps
  const chosen: Candidate | undefined = candidates.find((c) => c.id === picked) ?? candidates[0];

  const caseless = s.ignoreCase || (s.tab === 'examples' && !!chosen?.flags.includes('i'));
  const flags = flagsFor(s.anchor, caseless, s.anchor !== 'whole');
  const pattern = s.tab === 'builder' ? buildPattern(s.blocks, s.anchor) : chosen ? anchored(chosen.body, s.anchor) : '';
  const explanation = s.tab === 'builder' ? describe(s.blocks, s.anchor) : chosen?.blocks ? describe(chosen.blocks, s.anchor) : null;

  const updateBlock = (id: string, patch: Partial<Block>) => set({ blocks: s.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)) });
  const move = (i: number, d: number) => {
    const b = [...s.blocks];
    const j = i + d;
    if (j < 0 || j >= b.length) return;
    [b[i], b[j]] = [b[j], b[i]];
    set({ blocks: b });
  };
  const useInBuilder = (c: Candidate) =>
    set({ tab: 'builder', blocks: (c.blocks ?? []).map(fresh), test: [...yes, ...no].join('\n') });

  return (
    <div className="tool-view rg">
      <section className="options-panel rg-bar">
        <div className="seg rg-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={s.tab === 'examples'} className={s.tab === 'examples' ? 'seg-active' : ''} onClick={() => set({ tab: 'examples' })}>
            <Wand2 size={14} /> From examples
          </button>
          <button type="button" role="tab" aria-selected={s.tab === 'builder'} className={s.tab === 'builder' ? 'seg-active' : ''} onClick={() => set({ tab: 'builder' })}>
            <BlocksIcon size={14} /> Build step by step
          </button>
        </div>
        <div className="rg-global">
          <label className="option-item option-stacked">
            <span className="option-label">Match</span>
            <select className="option-input" value={s.anchor} onChange={(e) => set({ anchor: e.target.value as Anchor })}>
              <option value="whole">the whole value (validation)</option>
              <option value="line">each whole line</option>
              <option value="find">anywhere inside the text (search)</option>
            </select>
          </label>
          <label className="option-item option-checkbox">
            <input type="checkbox" checked={s.ignoreCase} onChange={(e) => set({ ignoreCase: e.target.checked })} />
            <span className="option-label">Ignore upper/lower case</span>
          </label>
        </div>
      </section>

      {s.tab === 'examples' ? (
        <>
          <div className="rg-two">
            <label className="pane rg-box">
              <span className="pane-header">
                <span className="pane-title">Should match</span>
                <span className="pane-subtitle">one example per line</span>
              </span>
              <textarea className="code-textarea" value={s.yes} onChange={(e) => set({ yes: e.target.value })} placeholder={'INV-2024-001\nINV-2023-117'} spellCheck={false} />
            </label>
            <label className="pane rg-box">
              <span className="pane-header">
                <span className="pane-title">Should not match</span>
                <span className="pane-subtitle">optional, one per line</span>
              </span>
              <textarea className="code-textarea" value={s.no} onChange={(e) => set({ no: e.target.value })} placeholder="INV-24-001" spellCheck={false} />
            </label>
          </div>

          {!candidates.length ? (
            <div className="muted-hint">Type a few values the regex should match, one per line. Two or three examples work best.</div>
          ) : (
            <section className="rg-cands" aria-label="Suggested patterns">
              {candidates.map((c, i) => {
                const misses = c.matched.filter((m) => !m).length;
                const lets = c.rejected.filter((r) => !r).length;
                return (
                  <div key={c.id} className={`rg-cand ${chosen?.id === c.id ? 'is-picked' : ''} ${c.ok ? '' : 'is-bad'}`}>
                    <button type="button" className="rg-cand-main" onClick={() => setPicked(c.id)} aria-pressed={chosen?.id === c.id}>
                      <span className="rg-cand-head">
                        <strong>{c.label}</strong>
                        {i === 0 && c.ok && <span className="rg-badge">Recommended</span>}
                        <span className={`rg-score ${c.ok ? 'is-ok' : 'is-warn'}`}>
                          {c.ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                          {c.ok
                            ? `matches all ${yes.length}${no.length ? `, rejects all ${no.length}` : ''}`
                            : [misses && `misses ${misses}`, lets && `also matches ${lets} it should not`].filter(Boolean).join(', ')}
                        </span>
                      </span>
                      <code className="rg-code">{anchored(c.body, s.anchor)}</code>
                      <span className="rg-note">{c.note}</span>
                    </button>
                    <div className="rg-cand-actions">
                      <CopyButton text={anchored(c.body, s.anchor)} />
                      {c.blocks && (
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => useInBuilder(c)} title="Open this pattern as editable steps">
                          <BlocksIcon size={14} /> Edit as steps
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </>
      ) : (
        <section className="options-panel rg-builder" aria-label="Steps">
          {s.blocks.length === 0 && <div className="muted-hint">Add the parts of the text in order, for example: Exact text “INV-”, then 4 digits.</div>}
          {s.blocks.map((b, i) => {
            const kind = BLOCK_KINDS.find((k) => k.value === b.kind)!;
            const fixed = b.kind === 'boundary';
            return (
              <div key={b.id} className="rg-step">
                <span className="rg-step-no">{i + 1}</span>
                <select className="option-input rg-kind" aria-label={`Step ${i + 1}: what`} value={b.kind} onChange={(e) => updateBlock(b.id, { kind: e.target.value as BlockKind })}>
                  {BLOCK_KINDS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </select>
                {!VALUE_KINDS.includes(b.kind) && <span aria-hidden="true" />}
                {VALUE_KINDS.includes(b.kind) && (
                  <input
                    className="option-input rg-value"
                    aria-label={`Step ${i + 1}: ${kind.label}`}
                    value={b.value ?? ''}
                    placeholder={kind.needsValue}
                    spellCheck={false}
                    onChange={(e) => updateBlock(b.id, { value: e.target.value })}
                  />
                )}
                {!fixed && (
                  <select
                    className="option-input rg-repeat"
                    aria-label={`Step ${i + 1}: how many times`}
                    value={b.repeat.kind}
                    onChange={(e) => {
                      const kind = e.target.value as RepeatKind;
                      updateBlock(b.id, { repeat: { ...b.repeat, kind, min: b.repeat.min ?? (kind === 'between' ? 1 : 2), max: b.repeat.max ?? 3 } });
                    }}
                  >
                    {REPEAT_KINDS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                )}
                {fixed && <span aria-hidden="true" />}
                {(fixed || !['exactly', 'between', 'atLeast'].includes(b.repeat.kind)) && <span aria-hidden="true" />}
                {!fixed && ['exactly', 'between', 'atLeast'].includes(b.repeat.kind) && (
                  <span className="rg-nums">
                    <input
                      className="option-input"
                      type="number"
                      min={0}
                      aria-label={`Step ${i + 1}: ${b.repeat.kind === 'between' ? 'at least' : 'times'}`}
                      value={b.repeat.min ?? 1}
                      onChange={(e) => updateBlock(b.id, { repeat: { ...b.repeat, min: Math.max(0, Number(e.target.value) || 0) } })}
                    />
                    {b.repeat.kind === 'between' && (
                      <>
                        <span>to</span>
                        <input
                          className="option-input"
                          type="number"
                          min={0}
                          aria-label={`Step ${i + 1}: at most`}
                          value={b.repeat.max ?? 3}
                          onChange={(e) => updateBlock(b.id, { repeat: { ...b.repeat, max: Math.max(0, Number(e.target.value) || 0) } })}
                        />
                      </>
                    )}
                  </span>
                )}
                {!fixed && (
                  <label className="option-item option-checkbox rg-capture" title="Capture this part so your code can read it, e.g. the year">
                    <input type="checkbox" checked={!!b.capture} onChange={(e) => updateBlock(b.id, { capture: e.target.checked })} />
                    <span className="option-label">Remember</span>
                  </label>
                )}
                {fixed && <span aria-hidden="true" />}
                {!(b.capture && !fixed) && <span aria-hidden="true" />}
                {b.capture && !fixed && (
                  <input className="option-input rg-name" aria-label={`Step ${i + 1}: group name`} value={b.name ?? ''} placeholder="name (optional)" onChange={(e) => updateBlock(b.id, { name: e.target.value })} />
                )}
                <span className="rg-step-tools">
                  <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move step ${i + 1} up`}>
                    <ArrowUp size={14} />
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={() => move(i, 1)} disabled={i === s.blocks.length - 1} aria-label={`Move step ${i + 1} down`}>
                    <ArrowDown size={14} />
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={() => set({ blocks: s.blocks.filter((x) => x.id !== b.id) })} aria-label={`Remove step ${i + 1}`}>
                    <Trash2 size={14} />
                  </button>
                </span>
              </div>
            );
          })}
          <div className="rg-add">
            <span className="option-label">Add a step:</span>
            {QUICK.map((k) => (
              <button key={k} type="button" className="btn btn-sm" onClick={() => set({ blocks: [...s.blocks, newBlock(k)] })}>
                <Plus size={13} /> {BLOCK_KINDS.find((x) => x.value === k)!.label.replace(/ \(.*\)$/, '')}
              </button>
            ))}
            {s.blocks.length > 0 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => set({ blocks: [] })}>
                Start again
              </button>
            )}
          </div>
        </section>
      )}

      {pattern && <Result pattern={pattern} flags={flags} explanation={explanation} anchor={s.anchor} s={s} set={set} yes={yes} no={no} lang={lang} setLang={setLang} />}
    </div>
  );
}

function Result({
  pattern,
  flags,
  explanation,
  anchor,
  s,
  set,
  yes,
  no,
  lang,
  setLang,
}: {
  pattern: string;
  flags: string;
  explanation: string[] | null;
  anchor: Anchor;
  s: Saved;
  set: (p: Partial<Saved>) => void;
  yes: string[];
  no: string[];
  lang: string;
  setLang: (l: string) => void;
}) {
  const literal = `/${pattern.replace(/\\.|\//g, (t) => (t === '/' ? '\\/' : t))}/${flags}`;
  const code = snippets(pattern, flags);
  // in examples mode the test box shows the examples; in the builder it is the user's own text
  const testText = s.tab === 'examples' ? [...yes, ...no].join('\n') : s.test;
  const check = useMemo(() => findMatches(pattern, flags, testText), [pattern, flags, testText]);
  let valid: RegExp | null = null;
  try {
    valid = new RegExp(pattern, flags.replace('g', ''));
  } catch {
    valid = null;
  }

  return (
    <>
      <section className="options-panel rg-result">
        <div className="rg-result-head">
          <span className="option-label">Your regex</span>
          <span className="rg-actions">
            <CopyButton text={pattern} label="Copy pattern" primary />
            <CopyButton text={literal} label="Copy as /…/" />
          </span>
        </div>
        <code className="rg-big">{literal}</code>
        {explanation && (
          <ol className="rg-explain">
            {explanation.map((l, i) => (
              <li key={i} className={i === 0 || (anchor !== 'find' && i === explanation.length - 1) ? 'rg-explain-frame' : ''}>
                {l}
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="rg-two">
        <section className="pane rg-box">
          <div className="pane-header">
            <span className="pane-title">Try it</span>
            <span className="pane-subtitle">
              {check.error ? 'invalid pattern' : anchor === 'whole' ? 'each line is checked as a value' : `${check.matches.length} match${check.matches.length === 1 ? '' : 'es'}`}
            </span>
          </div>
          {s.tab === 'builder' ? (
            <textarea className="code-textarea rg-test" value={s.test} onChange={(e) => set({ test: e.target.value })} placeholder="Type or paste text to test" spellCheck={false} />
          ) : null}
          {check.error ? (
            <div className="inline-error">{check.error}</div>
          ) : anchor === 'whole' ? (
            <ul className="rg-checks">
              {lines(testText).map((l, i) => {
                const ok = !!valid?.test(l);
                const expected = s.tab === 'examples' ? (i < yes.length ? true : false) : null;
                return (
                  <li key={i} className={ok ? 'is-ok' : 'is-no'}>
                    {ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    <code>{l}</code>
                    {expected !== null && ok !== expected && <span className="rg-unexpected">{expected ? 'should match' : 'should not match'}</span>}
                  </li>
                );
              })}
              {!lines(testText).length && <li className="muted-hint">Nothing to check yet.</li>}
            </ul>
          ) : (
            <pre className="rg-highlight">
              {(() => {
                const out: React.ReactNode[] = [];
                let at = 0;
                check.matches.forEach((m, i) => {
                  const start = m.index ?? 0;
                  out.push(<span key={`t${i}`}>{testText.slice(at, start)}</span>, <mark key={i}>{m[0]}</mark>);
                  at = start + m[0].length;
                });
                out.push(<span key="end">{testText.slice(at)}</span>);
                return out;
              })()}
            </pre>
          )}
          {no.length === 0 && s.tab === 'examples' && <span className="rg-tip">Tip: add values that should not match to make the pattern stricter.</span>}
        </section>

        <section className="pane rg-box">
          <div className="pane-header">
            <span className="pane-title">Use it in code</span>
            <CopyButton text={code.find((c) => c.lang === lang)?.code ?? ''} />
          </div>
          <div className="seg seg-sm rg-langs">
            {code.map((c) => (
              <button key={c.lang} type="button" className={lang === c.lang ? 'seg-active' : ''} onClick={() => setLang(c.lang)}>
                {c.lang}
              </button>
            ))}
          </div>
          <pre className="rg-snippet">{code.find((c) => c.lang === lang)?.code}</pre>
        </section>
      </div>
    </>
  );
}
