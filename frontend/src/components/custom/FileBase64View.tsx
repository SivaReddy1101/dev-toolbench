import { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { base64ToBytes, bytesToBase64, sniffType } from '../../utils/file-type';

const fmt = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`);

export default function FileBase64View() {
  const [tab, setTab] = useState<'encode' | 'decode'>('encode');
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number; mime: string } | null>(null);
  const [b64, setB64] = useState('');
  const [style, setStyle] = useState<'raw' | 'dataurl' | 'wrapped'>('raw');
  const [input, setInput] = useState('');
  const [decoded, setDecoded] = useState<{ bytes: Uint8Array; mime: string; ext: string } | null>(null);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');

  const encode = async (f: File) => {
    const bytes = new Uint8Array(await f.arrayBuffer());
    const mime = f.type || sniffType(bytes).mime;
    setFileInfo({ name: f.name, size: f.size, mime });
    setB64(bytesToBase64(bytes));
  };

  const shown = !b64 ? '' : style === 'dataurl' ? `data:${fileInfo?.mime ?? 'application/octet-stream'};base64,${b64}` : style === 'wrapped' ? b64.match(/.{1,76}/g)!.join('\n') : b64;

  const decode = (text: string) => {
    setInput(text);
    setError('');
    setDecoded(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview('');
    if (!text.trim()) return;
    try {
      const { bytes, mime } = base64ToBytes(text);
      const sniff = sniffType(bytes);
      const type = mime ?? sniff.mime;
      setDecoded({ bytes, mime: type, ext: sniff.ext });
      if (/^(image|audio|video)\/|application\/pdf/.test(type)) setPreview(URL.createObjectURL(new Blob([bytes as BlobPart], { type })));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not decode.');
    }
  };

  const save = () => {
    if (!decoded) return;
    const url = URL.createObjectURL(new Blob([decoded.bytes as BlobPart], { type: decoded.mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `decoded.${decoded.ext}`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'encode'} className={tab === 'encode' ? 'seg-active' : ''} onClick={() => setTab('encode')}>
            File → Base64
          </button>
          <button type="button" role="tab" aria-selected={tab === 'decode'} className={tab === 'decode' ? 'seg-active' : ''} onClick={() => setTab('decode')}>
            Base64 → File
          </button>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>Any file type: PDF, ZIP, fonts, audio, certificates… Read on this computer; nothing is uploaded.</p>
      </section>
      {tab === 'encode' ? (
        <section className="pane">
          <div className="pane-header">
            <div className="pane-title-group">
              <label className="btn btn-primary btn-sm">
                <Upload size={14} /> Choose a file
                <input type="file" className="sr-only" onChange={(e) => e.target.files?.[0] && encode(e.target.files[0])} />
              </label>
              {fileInfo && (
                <span className="pane-info">
                  {fileInfo.name} · {fmt(fileInfo.size)} · {fileInfo.mime} → {fmt(shown.length)} of Base64 (+33%)
                </span>
              )}
            </div>
            <div className="pane-actions">
              <div className="seg">
                {(
                  [
                    ['raw', 'Plain'],
                    ['dataurl', 'Data URL'],
                    ['wrapped', '76 per line (MIME)'],
                  ] as const
                ).map(([v, l]) => (
                  <button key={v} type="button" className={style === v ? 'seg-active' : ''} onClick={() => setStyle(v)}>
                    {l}
                  </button>
                ))}
              </div>
              <CopyButton text={shown} label="Copy" primary />
            </div>
          </div>
          <textarea className="code-textarea" readOnly value={shown.length > 2_000_000 ? `${shown.slice(0, 2_000_000)}\n… (shortened for display; Copy gets all of it)` : shown} aria-label="Base64 output" />
        </section>
      ) : (
        <div className="panes">
          <section className="pane">
            <div className="pane-header">
              <span className="pane-title">Base64 or data: URL</span>
            </div>
            <textarea className="code-textarea" value={input} onChange={(e) => decode(e.target.value)} placeholder="Paste Base64 here (data:…;base64, prefixes, line breaks and URL-safe - _ are fine)" spellCheck={false} />
          </section>
          <section className="pane">
            {error && <div className="inline-error">{error}</div>}
            {decoded && (
              <>
                <div className="zpl-toolbar" style={{ padding: 10 }}>
                  <span className="badge">{decoded.mime}</span>
                  <span className="muted">{fmt(decoded.bytes.length)}</span>
                  <button type="button" className="btn btn-primary btn-sm" onClick={save}>
                    <Download size={14} /> Download decoded.{decoded.ext}
                  </button>
                </div>
                <div className="zpl-stage">
                  {preview && decoded.mime.startsWith('image/') && <img src={preview} alt="Decoded" style={{ maxWidth: '100%' }} />}
                  {preview && decoded.mime.startsWith('audio/') && <audio src={preview} controls />}
                  {preview && decoded.mime.startsWith('video/') && <video src={preview} controls style={{ maxWidth: '100%' }} />}
                  {preview && decoded.mime === 'application/pdf' && <iframe src={preview} title="PDF preview" style={{ width: '100%', height: 480, border: 0 }} />}
                  {!preview && decoded.mime === 'text/plain' && <pre className="cmd-output" style={{ width: '100%' }}>{new TextDecoder().decode(decoded.bytes.subarray(0, 20000))}</pre>}
                  {!preview && decoded.mime !== 'text/plain' && <span className="muted">No preview for this file type; download it to open.</span>}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
