import { useState } from 'react';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { md5, sha1 } from '@noble/hashes/legacy.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { CheckCircle2, FileDigit, Upload, XCircle } from 'lucide-react';
import { CopyButton } from '../CopyButton';

interface HashResults {
  fileName: string;
  size: number;
  hashes: { name: string; value: string }[];
}

const size = (n: number) => (n < 1024 ? `${n} bytes` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);

export default function FileHashView() {
  const [results, setResults] = useState<HashResults | null>(null);
  const [error, setError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [expected, setExpected] = useState('');

  const hashFile = async (file: File) => {
    setBusy(true);
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      setResults({
        fileName: file.name,
        size: file.size,
        hashes: [
          { name: 'SHA-256', value: bytesToHex(sha256(buf)) },
          { name: 'SHA-512', value: bytesToHex(sha512(buf)) },
          { name: 'SHA-1', value: bytesToHex(sha1(buf)) },
          { name: 'MD5', value: bytesToHex(md5(buf)) },
        ],
      });
      setError(undefined);
    } catch {
      setError(`Could not read or hash file "${file.name}".`);
    }
    setBusy(false);
  };

  const want = expected.trim().toLowerCase().replace(/^[a-z0-9-]+[:=]\s*/, '').split(/\s+/)[0] ?? '';
  const match = want && results ? results.hashes.find((h) => h.value === want) : undefined;

  return (
    <div className="tool-view">
      <label
        className={`pk-drop fh-drop ${over ? 'is-over' : ''} ${results ? 'is-compact' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const f = e.dataTransfer.files[0];
          if (f) void hashFile(f);
        }}
      >
        <FileDigit size={results ? 22 : 34} />
        {results ? (
          <span>
            <strong>{results.fileName}</strong> · {size(results.size)} — drop another file or click to choose one
          </span>
        ) : (
          <>
            <strong>Drop a file here, or click to choose one</strong>
            <span>Get its SHA-256, SHA-512, SHA-1 and MD5 checksums. The file never leaves this computer.</span>
            <span className="btn btn-sm btn-primary">
              <Upload size={14} /> Choose file
            </span>
          </>
        )}
        <input
          type="file"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void hashFile(f);
            e.target.value = '';
          }}
        />
      </label>

      {busy && <div className="muted">Reading the file…</div>}
      {error && (
        <div className="inline-error" role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      {results && (
        <section className="options-panel cc-panel">
          <div className="fh-list">
            {results.hashes.map((h) => (
              <div key={h.name} className={`fh-row ${match?.name === h.name ? 'is-match' : ''}`}>
                <span className="fh-name">{h.name}</span>
                <code>{h.value}</code>
                <CopyButton text={h.value} label="" />
              </div>
            ))}
          </div>
          <label className="option-item option-stacked" style={{ width: '100%' }}>
            <span className="option-label">Compare with a published checksum (paste it from the download page)</span>
            <input className="option-input" style={{ width: '100%', fontFamily: 'ui-monospace, monospace' }} value={expected} onChange={(e) => setExpected(e.target.value)} placeholder="e.g. 9f86d081884c7d65…" spellCheck={false} />
          </label>
          {want && (
            <div className={`cv-verdict ${match ? 'is-ok' : 'is-warn'}`}>
              {match ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
              <div>{match ? <><strong>Match.</strong> The file's {match.name} is exactly this checksum.</> : <><strong>No match.</strong> None of the checksums above is this value: the file may be different, damaged, or a different algorithm was used.</>}</div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
