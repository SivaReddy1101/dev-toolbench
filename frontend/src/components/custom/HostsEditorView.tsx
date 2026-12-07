import { useState } from 'react';
import { Download, HardDriveDownload, Plus, Save, Trash2, Upload } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { BACKEND_URL, callBackend, isWebBuild } from '../../utils/backend';
import { parseHosts, validateEntry, writeHosts, type HostsLine } from '../../utils/hosts-file';

const SAMPLE = `# Hosts file sample
127.0.0.1       localhost
::1             localhost
127.0.0.1       myapp.test api.myapp.test  # local dev
# 10.0.0.5      staging.internal`;

export default function HostsEditorView() {
  const web = isWebBuild();
  const [lines, setLines] = useState<HostsLine[]>(() => parseHosts(SAMPLE));
  const [view, setView] = useState<'table' | 'text'>('table');
  const [text, setText] = useState('');
  const [status, setStatus] = useState<{ kind: 'ok' | 'err' | 'info'; msg: string } | null>(null);
  const [path, setPath] = useState('');
  const [busy, setBusy] = useState(false);

  const output = view === 'text' ? text : writeHosts(lines);
  const update = (i: number, patch: Partial<HostsLine>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const switchView = (v: 'table' | 'text') => {
    if (v === 'text') setText(writeHosts(lines));
    else setLines(parseHosts(text));
    setView(v);
  };
  const load = (content: string) => {
    setLines(parseHosts(content));
    setText(content);
  };

  const loadFromComputer = async () => {
    setBusy(true);
    try {
      const r = await callBackend<{ path: string; content: string }>('/api/system/hosts');
      load(r.content);
      setPath(r.path);
      setStatus({ kind: 'ok', msg: `Loaded ${r.path}` });
    } catch (e) {
      setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Could not load.' });
    } finally {
      setBusy(false);
    }
  };

  const saveToComputer = async () => {
    const errors = (view === 'table' ? lines : parseHosts(text)).map(validateEntry).filter(Boolean);
    if (errors.length) {
      setStatus({ kind: 'err', msg: `Fix ${errors.length} line${errors.length > 1 ? 's' : ''} first: ${errors[0]}` });
      return;
    }
    if (!window.confirm(`Save these changes to ${path || 'the hosts file'}? A backup copy (hosts.devtoolbench.bak) is kept, and Windows may ask for permission.`)) return;
    setBusy(true);
    setStatus({ kind: 'info', msg: 'Saving… if Windows asks for permission, choose Yes.' });
    try {
      const res = await fetch(`${BACKEND_URL}/api/system/hosts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Dev-Toolbench': '1' },
        body: JSON.stringify({ content: output }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : `Backend error (${res.status})`);
      setStatus({ kind: 'ok', msg: `Saved. Backup: ${data.backup}. Run ipconfig /flushdns if a browser still uses the old address.` });
    } catch (e) {
      setStatus({ kind: 'err', msg: e instanceof TypeError ? 'The local backend is not running, so the file cannot be saved here. Download it and copy it into place instead.' : e instanceof Error ? e.message : 'Could not save.' });
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([output.replace(/\r?\n/g, '\r\n')], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hosts';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const entries = lines.map((l, i) => ({ l, i })).filter(({ l }) => l.kind === 'entry');

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        {!web && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={loadFromComputer} disabled={busy}>
            <HardDriveDownload size={14} /> Load this computer’s hosts file
          </button>
        )}
        <label className="btn btn-ghost btn-sm">
          <Upload size={14} /> Open file
          <input type="file" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { load(await f.text()); setPath(''); setStatus({ kind: 'ok', msg: `Opened ${f.name}` }); } }} />
        </label>
        <div className="seg">
          <button type="button" className={view === 'table' ? 'seg-active' : ''} onClick={() => switchView('table')}>Table</button>
          <button type="button" className={view === 'text' ? 'seg-active' : ''} onClick={() => switchView('text')}>Text</button>
        </div>
        <span style={{ flex: 1 }} />
        <CopyButton text={output} label="Copy" />
        <button type="button" className="btn btn-ghost btn-sm" onClick={download}>
          <Download size={14} /> Download
        </button>
        {!web && (
          <button type="button" className="btn btn-primary btn-sm" onClick={saveToComputer} disabled={busy}>
            <Save size={14} /> Save to this computer
          </button>
        )}
      </section>
      {status && <div className={status.kind === 'err' ? 'inline-error' : 'badge'} style={{ padding: '8px 12px', width: 'fit-content' }}>{status.msg}</div>}
      {view === 'table' ? (
        <section className="size-table-card hosts-table-wrap">
          <table className="data-table hosts-table">
            <thead>
              <tr>
                <th>On</th>
                <th>IP address</th>
                <th>Host names (space-separated)</th>
                <th>Comment</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {entries.map(({ l, i }) => {
                const err = validateEntry(l);
                return (
                  <tr key={i} className={l.enabled ? '' : 'hosts-off'}>
                    <td><input type="checkbox" checked={l.enabled} onChange={(e) => update(i, { enabled: e.target.checked })} aria-label="Enabled" /></td>
                    <td><input className="option-input" aria-label={`IP address, line ${i + 1}`} value={l.ip} onChange={(e) => update(i, { ip: e.target.value.trim() })} aria-invalid={!!err} title={err} /></td>
                    <td><input className="option-input" aria-label={`Host names, line ${i + 1}`} value={l.hosts} onChange={(e) => update(i, { hosts: e.target.value })} aria-invalid={!!err} title={err} /></td>
                    <td><input className="option-input" aria-label={`Comment, line ${i + 1}`} value={l.comment} onChange={(e) => update(i, { comment: e.target.value })} /></td>
                    <td>
                      <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label="Remove line" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="zpl-toolbar" style={{ padding: 10 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLines((ls) => [...ls, { kind: 'entry', enabled: true, ip: '127.0.0.1', hosts: '', comment: '', raw: '' }])}>
              <Plus size={14} /> Add entry
            </button>
            <span className="muted" style={{ fontSize: 12 }}>Untick to turn an entry off (it becomes a # comment). Other comments in the file are kept as they are.</span>
          </div>
        </section>
      ) : (
        <section className="pane">
          <textarea className="code-textarea" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="Hosts file text" />
        </section>
      )}
      <p className="muted" style={{ fontSize: 12 }}>
        Windows: C:\Windows\System32\drivers\etc\hosts · macOS/Linux: /etc/hosts.{' '}
        {web
          ? 'A website can’t read or change that file: open it here with Open file, edit, then Download and copy it into place as an administrator. The desktop app can load and save it directly.'
          : 'Saving needs the local backend and administrator permission; without them, download the file and copy it into place.'}
      </p>
    </div>
  );
}
