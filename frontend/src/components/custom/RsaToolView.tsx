import { useState } from 'react';
import { CopyButton } from '../CopyButton';
import { generateRsaPem, publicFromPrivate, rsaDecrypt, rsaEncrypt, rsaSign, rsaVerify, type RsaPadding } from '../../utils/rsa';

type Tab = 'encrypt' | 'decrypt' | 'sign' | 'verify' | 'public' | 'generate';

const TABS: { id: Tab; label: string; help: string }[] = [
  { id: 'encrypt', label: 'Encrypt', help: 'Uses the PUBLIC key. Only the matching private key can read the result.' },
  { id: 'decrypt', label: 'Decrypt', help: 'Uses the PRIVATE key to read text encrypted with its public key.' },
  { id: 'sign', label: 'Sign', help: 'Uses the PRIVATE key (RSA PKCS#1 v1.5 with SHA-256). Anyone with the public key can check it.' },
  { id: 'verify', label: 'Verify', help: 'Uses the PUBLIC key to check a signature made with the private key.' },
  { id: 'public', label: 'Private → public key', help: 'Get the public key that belongs to a private key (PKCS#1 or PKCS#8, encrypted keys too).' },
  { id: 'generate', label: 'Make a key pair', help: 'New RSA keys made on this computer with the browser’s crypto. Nothing is sent anywhere.' },
];

const needsPrivate = (t: Tab) => t === 'decrypt' || t === 'sign' || t === 'public';

export default function RsaToolView() {
  const [tab, setTab] = useState<Tab>('encrypt');
  const [publicPem, setPublicPem] = useState('');
  const [privatePem, setPrivatePem] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [message, setMessage] = useState('');
  const [signature, setSignature] = useState('');
  const [padding, setPadding] = useState<RsaPadding>('oaep-sha256');
  const [bits, setBits] = useState<2048 | 3072 | 4096>(2048);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setError('');
    setResult('');
    setBusy(true);
    try {
      switch (tab) {
        case 'encrypt':
          setResult(await rsaEncrypt(publicPem, message, padding));
          break;
        case 'decrypt':
          setResult(await rsaDecrypt(privatePem, passphrase, message, padding));
          break;
        case 'sign':
          setResult(await rsaSign(privatePem, passphrase, message));
          break;
        case 'verify':
          setResult((await rsaVerify(publicPem, message, signature)) ? '✓ Valid: signed by the private key that matches this public key, and the message has not changed.' : '✗ Not valid: different key, different message, or the signature was changed.');
          break;
        case 'public': {
          const r = await publicFromPrivate(privatePem, passphrase);
          setResult(`${r.pem}\n# Same key, PKCS#1 format (BEGIN RSA PUBLIC KEY):\n${r.pkcs1}\n# ${r.bits}-bit · SHA-256 fingerprint\n# ${r.fingerprint}`);
          break;
        }
        case 'generate': {
          const kp = await generateRsaPem(bits);
          setPrivatePem(kp.privatePem);
          setPublicPem(kp.publicPem);
          setResult(`${kp.publicPem}\n${kp.privatePem}`);
          break;
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const info = TABS.find((t) => t.id === tab)!;
  const keyBox = needsPrivate(tab) ? (
    <>
      <label className="option-label" htmlFor="rsa-priv">Private key (PEM)</label>
      <textarea id="rsa-priv" className="code-textarea rsa-key" value={privatePem} onChange={(e) => setPrivatePem(e.target.value)} placeholder="-----BEGIN PRIVATE KEY-----" spellCheck={false} />
      <input className="option-input" type="password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} placeholder="Passphrase (only for encrypted keys)" autoComplete="off" aria-label="Key passphrase" />
    </>
  ) : tab !== 'generate' ? (
    <>
      <label className="option-label" htmlFor="rsa-pub">Public key (PEM) or certificate</label>
      <textarea id="rsa-pub" className="code-textarea rsa-key" value={publicPem} onChange={(e) => setPublicPem(e.target.value)} placeholder="-----BEGIN PUBLIC KEY-----" spellCheck={false} />
    </>
  ) : null;

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        <div className="seg" role="tablist" aria-label="Action">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'seg-active' : ''} onClick={() => { setTab(t.id); setResult(''); setError(''); }}>
              {t.label}
            </button>
          ))}
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>{info.help}</p>
      </section>

      <div className="panes">
        <section className="pane rsa-pane">
          {keyBox}
          {tab === 'generate' && (
            <div className="zpl-setting-row">
              <span className="option-label">Key size</span>
              <select className="option-input" aria-label="Key size" value={bits} onChange={(e) => setBits(Number(e.target.value) as 2048)}>
                <option value={2048}>2048 bits (standard)</option>
                <option value={3072}>3072 bits</option>
                <option value={4096}>4096 bits (slower)</option>
              </select>
            </div>
          )}
          {(tab === 'encrypt' || tab === 'decrypt') && (
            <div className="zpl-setting-row">
              <span className="option-label">Padding</span>
              <select className="option-input" aria-label="Padding" value={padding} onChange={(e) => setPadding(e.target.value as RsaPadding)}>
                <option value="oaep-sha256">OAEP with SHA-256 (recommended)</option>
                <option value="oaep-sha1">OAEP with SHA-1 (OpenSSL default)</option>
                <option value="pkcs1">PKCS#1 v1.5 (old systems)</option>
              </select>
            </div>
          )}
          {tab !== 'public' && tab !== 'generate' && (
            <>
              <label className="option-label" htmlFor="rsa-msg">{tab === 'decrypt' ? 'Encrypted text (Base64)' : 'Message'}</label>
              <textarea id="rsa-msg" className="code-textarea rsa-msg" value={message} onChange={(e) => setMessage(e.target.value)} spellCheck={false} />
            </>
          )}
          {tab === 'verify' && (
            <>
              <label className="option-label" htmlFor="rsa-sig">Signature (Base64)</label>
              <textarea id="rsa-sig" className="code-textarea rsa-msg" value={signature} onChange={(e) => setSignature(e.target.value)} spellCheck={false} />
            </>
          )}
          <div>
            <button type="button" className="btn btn-primary" onClick={go} disabled={busy}>
              {busy ? 'Working…' : info.label}
            </button>
          </div>
        </section>
        <section className="pane">
          <div className="pane-header">
            <span className="pane-title">Result</span>
            <div className="pane-actions">
              <CopyButton text={result} label="Copy" primary />
            </div>
          </div>
          {error && <div className="inline-error" role="alert">{error}</div>}
          <textarea className="code-textarea" readOnly value={result} spellCheck={false} aria-label="Result" />
        </section>
      </div>
    </div>
  );
}
