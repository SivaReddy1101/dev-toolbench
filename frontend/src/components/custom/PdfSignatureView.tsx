import { useState } from 'react';
import { CheckCircle2, FileSignature, HelpCircle, Upload, XCircle } from 'lucide-react';
import { checkPdfSignatures, parsePdfDate, type CertInfo, type PdfSignature } from '../../utils/pdf-signature';

const Mark = ({ ok, yes, no, unknown }: { ok: boolean | null; yes: string; no: string; unknown: string }) => (
  <div className={`pdfsig-check ${ok === true ? 'is-ok' : ok === false ? 'is-bad' : 'is-unknown'}`}>
    {ok === true ? <CheckCircle2 size={16} /> : ok === false ? <XCircle size={16} /> : <HelpCircle size={16} />}
    <span>{ok === true ? yes : ok === false ? no : unknown}</span>
  </div>
);

const Cert = ({ c, label }: { c: CertInfo; label?: string }) => (
  <tr>
    <td className="muted">{label ?? ''}</td>
    <td>
      <div><strong>{c.subject}</strong></div>
      <div className="muted" style={{ fontSize: 12 }}>
        Issued by {c.selfSigned ? 'itself (self-signed)' : c.issuer} · {c.keyType} · valid {c.notBefore.toLocaleDateString()} – {c.notAfter.toLocaleDateString()} · serial {c.serial}
      </div>
    </td>
  </tr>
);

export default function PdfSignatureView() {
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [sigs, setSigs] = useState<PdfSignature[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const open = async (f: File) => {
    setBusy(true);
    setError('');
    setSigs(null);
    setFile({ name: f.name, size: f.size });
    try {
      setSigs(await checkPdfSignatures(new Uint8Array(await f.arrayBuffer())));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read this file.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="tool-view" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) void open(f); }}>
      <section className="options-panel cmd-toolbar">
        <label className="btn btn-primary btn-sm">
          <Upload size={14} /> Open a signed PDF
          <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => e.target.files?.[0] && open(e.target.files[0])} />
        </label>
        <span className="muted" style={{ fontSize: 12.5 }}>
          {busy ? 'Checking…' : file ? `${file.name} · ${(file.size / 1024).toFixed(0)} KB` : 'or drop it here. The file is checked on this computer and not uploaded.'}
        </span>
      </section>
      {error && <div className="inline-error">{error}</div>}
      {sigs && sigs.length === 0 && <p className="muted">No digital signatures found in this PDF.</p>}
      {sigs?.map((s) => {
        const changedAfter = !s.coversWholeFile;
        const allGood = s.digestOk && s.signatureOk && !s.problems.length;
        return (
          <section key={s.index} className="size-table-card pdfsig-card">
            <header className="zpl-toolbar">
              <FileSignature size={18} />
              <div className="size-heading">
                Signature {s.index}
                {s.signerName ? ` · ${s.signerName}` : ''}
                {s.fieldName ? <span className="muted"> ({s.fieldName})</span> : null}
              </div>
              <span className={`badge ${allGood ? 'pdfsig-good' : 'pdfsig-bad'}`}>{allGood ? (changedAfter ? 'Valid, later changes' : 'Valid') : 'Not valid'}</span>
            </header>
            <div className="pdfsig-checks">
              <Mark ok={s.digestOk} yes="The signed part of the document has not been changed." no="The document was changed after it was signed." unknown="Could not check whether the document changed." />
              <Mark ok={s.signatureOk} yes="The signature matches the signer’s certificate." no="The signature does not match the signer’s certificate." unknown="Could not check the signature itself." />
              <Mark
                ok={changedAfter ? null : true}
                yes="The signature covers the whole file."
                no=""
                unknown={`${s.bytesAfter.toLocaleString()} bytes were added after this signature (later signatures, form filling or annotations). Those additions are not covered by this signature.`}
              />
              <Mark ok={s.validAtSigning} yes="The certificate was within its validity dates at signing time." no="The certificate was expired or not yet valid at signing time." unknown="Signing time unknown, so certificate dates were not checked." />
              <div className="pdfsig-check is-unknown">
                <HelpCircle size={16} />
                <span>Trust is not checked: this tool does not know which certificate authorities you trust. Check the issuer below (Adobe Reader checks it against its trust list).</span>
              </div>
            </div>
            {s.problems.map((p) => (
              <div key={p} className="inline-error" style={{ margin: '0 12px 8px' }}>{p}</div>
            ))}
            <table className="data-table size-table">
              <tbody>
                <tr><td className="muted">Signed at</td><td>{s.signingTime?.toLocaleString() ?? (s.pdfDate ? parsePdfDate(s.pdfDate)?.toLocaleString() ?? s.pdfDate : '—')}{s.hasTimestamp ? ' · includes a trusted timestamp' : ''}</td></tr>
                {s.reason && <tr><td className="muted">Reason</td><td>{s.reason}</td></tr>}
                {s.location && <tr><td className="muted">Location</td><td>{s.location}</td></tr>}
                <tr><td className="muted">Format</td><td>{s.subFilter || '—'} · {s.digestAlgorithm || '—'}</td></tr>
                <tr><td className="muted">Byte range</td><td><code>[{s.byteRange.join(' ')}]</code></td></tr>
                {s.signer && <Cert c={s.signer} label="Signer" />}
                {s.certs.filter((c) => c !== s.signer && c.subject !== s.signer?.subject).map((c, i) => <Cert key={i} c={c} label={i === 0 ? 'Chain' : ''} />)}
              </tbody>
            </table>
          </section>
        );
      })}
    </div>
  );
}
