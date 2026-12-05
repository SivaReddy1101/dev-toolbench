import { useState } from 'react';
import { Download, FileArchive, Upload } from 'lucide-react';
import { joinParts, splitByLines, splitBySize, splitIntoCount, type Part } from '../../utils/file-split';

type Mode = 'lines' | 'size' | 'count';

const fmtBytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`);

function download(name: string, bytes: Uint8Array | Blob) {
  const blob = bytes instanceof Blob ? bytes : new Blob([bytes as BlobPart]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function FileSplitterView() {
  const [tab, setTab] = useState<'split' | 'join'>('split');
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<Mode>('lines');
  const [lines, setLines] = useState(1000);
  const [keepHeader, setKeepHeader] = useState(true);
  const [size, setSize] = useState(1);
  const [unit, setUnit] = useState(1048576);
  const [count, setCount] = useState(3);
  const [parts, setParts] = useState<Part[]>([]);
  const [joinFiles, setJoinFiles] = useState<File[]>([]);
  const [error, setError] = useState('');

  const split = async () => {
    if (!file) return;
    setError('');
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (mode === 'lines') setParts(splitByLines(file.name, new TextDecoder().decode(bytes), lines, keepHeader));
      else if (mode === 'size') setParts(splitBySize(file.name, bytes, size * unit));
      else setParts(splitIntoCount(file.name, bytes, count));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not split the file.');
    }
  };

  const zipAll = async () => {
    const { zipSync } = await import('fflate');
    const zip = zipSync(Object.fromEntries(parts.map((p) => [p.name, p.bytes])), { level: 0 });
    download(`${file?.name ?? 'parts'}.parts.zip`, zip);
  };

  const join = async () => {
    const loaded = await Promise.all(joinFiles.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })));
    const joined = joinParts(loaded);
    const first = [...joinFiles].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))[0]?.name ?? 'joined';
    download(first.replace(/\.part\d+/, ''), joined);
  };

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'split'} className={tab === 'split' ? 'seg-active' : ''} onClick={() => setTab('split')}>
            Split a file
          </button>
          <button type="button" role="tab" aria-selected={tab === 'join'} className={tab === 'join' ? 'seg-active' : ''} onClick={() => setTab('join')}>
            Join parts back
          </button>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>The file is read on this computer; nothing is uploaded.</p>
      </section>

      {tab === 'split' ? (
        <section className="options-panel zpl-settings">
          <label className="btn btn-ghost" style={{ width: 'fit-content' }}>
            <Upload size={14} /> {file ? `${file.name} · ${fmtBytes(file.size)}` : 'Choose a file'}
            <input type="file" className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setParts([]); }} />
          </label>
          <div className="seg" role="radiogroup" aria-label="Split by">
            {(
              [
                ['lines', 'By number of lines'],
                ['size', 'By size'],
                ['count', 'Into N equal parts'],
              ] as [Mode, string][]
            ).map(([m, l]) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'seg-active' : ''} onClick={() => setMode(m)}>
                {l}
              </button>
            ))}
          </div>
          {mode === 'lines' && (
            <div className="zpl-size">
              <input className="option-input" type="number" min={1} value={lines} onChange={(e) => setLines(Math.max(1, Number(e.target.value) || 1))} aria-label="Lines per part" />
              <span className="muted">lines per part</span>
              <label className="zpl-inline">
                <input type="checkbox" checked={keepHeader} onChange={(e) => setKeepHeader(e.target.checked)} /> repeat the first line (CSV header) in every part
              </label>
            </div>
          )}
          {mode === 'size' && (
            <div className="zpl-size">
              <input className="option-input" type="number" min={1} value={size} onChange={(e) => setSize(Math.max(1, Number(e.target.value) || 1))} aria-label="Part size" />
              <select className="option-input" value={unit} onChange={(e) => setUnit(Number(e.target.value))} aria-label="Unit">
                <option value={1024}>KB</option>
                <option value={1048576}>MB</option>
              </select>
              <span className="muted">per part (exact bytes; may cut a line in half)</span>
            </div>
          )}
          {mode === 'count' && (
            <div className="zpl-size">
              <input className="option-input" type="number" min={2} max={1000} value={count} onChange={(e) => setCount(Math.max(2, Number(e.target.value) || 2))} aria-label="Number of parts" />
              <span className="muted">parts</span>
            </div>
          )}
          <div className="zpl-toolbar">
            <button type="button" className="btn btn-primary" disabled={!file} onClick={split}>
              Split
            </button>
            {parts.length > 1 && (
              <button type="button" className="btn btn-ghost" onClick={zipAll}>
                <FileArchive size={14} /> Download all as ZIP
              </button>
            )}
          </div>
          {error && <div className="inline-error">{error}</div>}
          {parts.length > 0 && (
            <table className="data-table size-table">
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Size</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {parts.slice(0, 500).map((p) => (
                  <tr key={p.name}>
                    <td>{p.name}</td>
                    <td className="num">{fmtBytes(p.bytes.length)}</td>
                    <td>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => download(p.name, p.bytes)}>
                        <Download size={13} /> Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {parts.length > 500 && <p className="muted">Showing the first 500 of {parts.length} parts; use “Download all as ZIP”.</p>}
        </section>
      ) : (
        <section className="options-panel zpl-settings">
          <label className="btn btn-ghost" style={{ width: 'fit-content' }}>
            <Upload size={14} /> Choose all the parts
            <input type="file" multiple className="sr-only" onChange={(e) => setJoinFiles([...(e.target.files ?? [])])} />
          </label>
          {joinFiles.length > 0 && (
            <>
              <p className="muted" style={{ margin: 0 }}>
                {joinFiles.length} files · {fmtBytes(joinFiles.reduce((n, f) => n + f.size, 0))} · joined in name order (part2 before part10)
              </p>
              <button type="button" className="btn btn-primary" style={{ width: 'fit-content' }} onClick={join}>
                <Download size={14} /> Join & download
              </button>
            </>
          )}
        </section>
      )}
    </div>
  );
}
