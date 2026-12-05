import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import {
  COMMANDS,
  PLAYBOOKS,
  TOPICS,
  type CommandEntry,
  type CommandLine,
  type OsName,
} from '../../data/troubleshooting-commands';
import { EXAMPLES } from '../../data/troubleshooting-examples';

type OsFilter = 'both' | OsName;
type View = 'commands' | 'playbooks';

const FILL_KEYS = ['host', 'port', 'domain', 'service', 'pid', 'path', 'user'] as const;
type FillKey = (typeof FILL_KEYS)[number];

const OS_LABEL: Record<OsName, string> = { windows: 'Windows', linux: 'Linux' };

function fillPlaceholders(cmd: string, fills: Partial<Record<FillKey, string>>): string {
  return cmd.replace(/<([a-z]+)>/g, (whole, key: string) => {
    const value = fills[key as FillKey];
    return value && value.trim() ? value.trim() : whole;
  });
}

function matches(entry: CommandEntry, query: string): boolean {
  if (!query) return true;
  const haystack = [
    entry.task,
    entry.explain,
    entry.lookFor ?? '',
    entry.topic,
    ...(entry.tags ?? []),
    ...entry.windows.map((c) => `${c.cmd} ${c.note ?? ''}`),
    ...entry.linux.map((c) => `${c.cmd} ${c.note ?? ''}`),
    ...(EXAMPLES[entry.id] ?? []).map((x) => `${x.cmd} ${x.meaning}`),
  ]
    .join(' ')
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
}

function CommandRow({ line, fills }: { line: CommandLine; fills: Partial<Record<FillKey, string>> }) {
  const text = fillPlaceholders(line.cmd, fills);
  return (
    <li className="cmd-line">
      <div className="cmd-line-main">
        <code className="cmd-code">{text}</code>
        <CopyButton text={text} label="" />
      </div>
      {(line.shell || line.note) && (
        <div className="cmd-line-meta">
          {line.shell && <span className={`cmd-shell cmd-shell-${line.shell.toLowerCase()}`}>{line.shell}</span>}
          {line.note && <span>{line.note}</span>}
        </div>
      )}
    </li>
  );
}

function CommandCard({
  entry,
  os,
  fills,
}: {
  entry: CommandEntry;
  os: OsFilter;
  fills: Partial<Record<FillKey, string>>;
}) {
  const columns: OsName[] = os === 'both' ? ['windows', 'linux'] : [os];
  const examples = (EXAMPLES[entry.id] ?? []).filter((x) => os === 'both' || x.os === os);
  return (
    <article className="cmd-card" id={`cmd-${entry.id}`}>
      <header className="cmd-card-header">
        <h3 className="cmd-card-title">{entry.task}</h3>
        <span className="badge">{entry.topic}</span>
      </header>
      <p className="cmd-explain">{entry.explain}</p>
      <div className={`cmd-columns ${columns.length === 1 ? 'cmd-columns-1' : ''}`}>
        {columns.map((name) => (
          <div key={name} className="cmd-column">
            <div className={`cmd-os cmd-os-${name}`}>{OS_LABEL[name]}</div>
            <ul className="cmd-list">
              {entry[name].map((line) => (
                <CommandRow key={line.cmd} line={line} fills={fills} />
              ))}
            </ul>
          </div>
        ))}
      </div>
      {examples.length > 0 && (
        <details className="cmd-examples" open>
          <summary>Examples with sample output ({examples.length})</summary>
          {examples.map((x) => {
            const text = fillPlaceholders(x.cmd, fills);
            return (
              <div key={x.cmd} className="cmd-example">
                <div className="cmd-line-main">
                  <span className={`cmd-os cmd-os-${x.os}`}>{OS_LABEL[x.os]}</span>
                  <code className="cmd-code">{text}</code>
                  <CopyButton text={text} label="" />
                </div>
                {x.output && <pre className="cmd-output">{x.output}</pre>}
                <p className="cmd-example-meaning">{x.meaning}</p>
              </div>
            );
          })}
        </details>
      )}
      {entry.lookFor && (
        <p className="cmd-look-for">
          <strong>What to look for: </strong>
          {entry.lookFor}
        </p>
      )}
    </article>
  );
}

export default function TroubleshootingCommandsView() {
  const [view, setView] = useState<View>('commands');
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<string>('all');
  const [os, setOs] = useState<OsFilter>('both');
  const [fills, setFills] = useState<Partial<Record<FillKey, string>>>({});
  const [showFill, setShowFill] = useState(false);

  const visible = useMemo(
    () => COMMANDS.filter((e) => (topic === 'all' || e.topic === topic) && matches(e, query.trim())),
    [query, topic],
  );

  const topicCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of COMMANDS) if (matches(e, query.trim())) counts.set(e.topic, (counts.get(e.topic) ?? 0) + 1);
    return counts;
  }, [query]);

  const byId = useMemo(() => new Map(COMMANDS.map((e) => [e.id, e])), []);

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar" aria-label="Filters">
        <div className="cmd-toolbar-row">
          <div className="seg" role="tablist" aria-label="View">
            <button type="button" role="tab" aria-selected={view === 'commands'} className={view === 'commands' ? 'seg-active' : ''} onClick={() => setView('commands')}>
              Commands
            </button>
            <button type="button" role="tab" aria-selected={view === 'playbooks'} className={view === 'playbooks' ? 'seg-active' : ''} onClick={() => setView('playbooks')}>
              Step-by-step fixes
            </button>
          </div>

          <div className="seg" role="radiogroup" aria-label="Operating system">
            {(['both', 'windows', 'linux'] as OsFilter[]).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={os === value}
                className={os === value ? 'seg-active' : ''}
                onClick={() => setOs(value)}
              >
                {value === 'both' ? 'Both' : OS_LABEL[value]}
              </button>
            ))}
          </div>

          {view === 'commands' && (
            <label className="cmd-search">
              <Search size={15} aria-hidden="true" />
              <input
                type="text"
                value={query}
                placeholder="Search: dns, port in use, disk full, ping…"
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search commands"
              />
              {query && (
                <button type="button" className="btn-icon" aria-label="Clear search" onClick={() => setQuery('')}>
                  <X size={14} />
                </button>
              )}
            </label>
          )}

          <button type="button" className={`btn btn-sm ${showFill ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setShowFill((v) => !v)}>
            Fill in &lt;host&gt;, &lt;port&gt;…
          </button>
        </div>

        {showFill && (
          <div className="cmd-fill-row">
            {FILL_KEYS.map((key) => (
              <label key={key} className="option-item option-stacked">
                <span className="option-label">{`<${key}>`}</span>
                <input
                  className="option-input"
                  value={fills[key] ?? ''}
                  placeholder={key === 'host' ? 'example.com' : key === 'port' ? '443' : ''}
                  onChange={(e) => setFills((prev) => ({ ...prev, [key]: e.target.value }))}
                />
              </label>
            ))}
          </div>
        )}

        {view === 'commands' && (
          <div className="chip-row">
            <button type="button" className={`chip ${topic === 'all' ? 'chip-active' : ''}`} onClick={() => setTopic('all')}>
              All <span className="chip-count">{[...topicCounts.values()].reduce((a, b) => a + b, 0)}</span>
            </button>
            {TOPICS.map((t) => (
              <button key={t} type="button" className={`chip ${topic === t ? 'chip-active' : ''}`} onClick={() => setTopic(t)}>
                {t} <span className="chip-count">{topicCounts.get(t) ?? 0}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {view === 'commands' ? (
        visible.length ? (
          <div className="cmd-cards">
            {visible.map((entry) => (
              <CommandCard key={entry.id} entry={entry} os={os} fills={fills} />
            ))}
          </div>
        ) : (
          <div className="search-empty">No command matches “{query}”. Try a shorter word such as “dns” or “port”.</div>
        )
      ) : (
        <div className="cmd-cards">
          {PLAYBOOKS.map((pb) => (
            <article key={pb.id} className="cmd-card">
              <header className="cmd-card-header">
                <h3 className="cmd-card-title">{pb.title}</h3>
              </header>
              <p className="cmd-explain">{pb.symptom}</p>
              <ol className="playbook-steps">
                {pb.steps.map((step) => (
                  <li key={step.title}>
                    <div className="playbook-step-title">{step.title}</div>
                    <div className="cmd-explain">{step.why}</div>
                    {step.entryIds.map((id) => {
                      const entry = byId.get(id);
                      if (!entry) return null;
                      const columns: OsName[] = os === 'both' ? ['windows', 'linux'] : [os];
                      return (
                        <div key={id} className={`cmd-columns ${columns.length === 1 ? 'cmd-columns-1' : ''}`}>
                          {columns.map((name) => (
                            <div key={name} className="cmd-column">
                              <div className={`cmd-os cmd-os-${name}`}>{OS_LABEL[name]}</div>
                              <ul className="cmd-list">
                                {entry[name].slice(0, 2).map((line) => (
                                  <CommandRow key={line.cmd} line={line} fills={fills} />
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
