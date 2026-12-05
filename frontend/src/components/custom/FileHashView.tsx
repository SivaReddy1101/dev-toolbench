import { useState } from 'react';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { md5, sha1 } from '@noble/hashes/legacy.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { Upload } from 'lucide-react';

interface HashResults {
  fileName: string;
  size: number;
  md5: string;
  sha1: string;
  sha256: string;
  sha512: string;
}

export default function FileHashView() {
  const [results, setResults] = useState<HashResults | null>(null);
  const [error, setError] = useState<string | undefined>(undefined);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      setResults({
        fileName: file.name,
        size: file.size,
        md5: bytesToHex(md5(buf)),
        sha1: bytesToHex(sha1(buf)),
        sha256: bytesToHex(sha256(buf)),
        sha512: bytesToHex(sha512(buf)),
      });
      setError(undefined);
    } catch {
      setError(`Could not read or hash file "${file.name}".`);
    }
    e.target.value = '';
  };

  return (
    <div className="tool-view">
      <div className="options-bar">
        <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
          <Upload size={15} />
          <span>Choose file to hash</span>
          <input type="file" className="sr-only" onChange={handleFile} />
        </label>
        {results && (
          <span className="pane-info">
            {results.fileName} ({results.size.toLocaleString()} bytes)
          </span>
        )}
      </div>

      {error && (
        <div className="inline-error" role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      <section className="pane">
        <div className="pane-header">
          <span className="pane-title">Checksums</span>
        </div>
        <div className="custom-scroll-pane">
          {!results ? (
            <span className="muted-hint">Select any local file to compute MD5, SHA-1, SHA-256, and SHA-512 locally.</span>
          ) : (
            <div className="hash-table">
              <div><strong>MD5:</strong> <code>{results.md5}</code></div>
              <div><strong>SHA-1:</strong> <code>{results.sha1}</code></div>
              <div><strong>SHA-256:</strong> <code>{results.sha256}</code></div>
              <div><strong>SHA-512:</strong> <code>{results.sha512}</code></div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
