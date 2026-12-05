import { useState } from 'react';
import { CopyButton } from '../CopyButton';
import { pgpDecrypt, pgpEncrypt, pgpGenerate, pgpInspect, pgpSign, pgpVerify } from '../../utils/pgp';

type Tab = 'generate' | 'encrypt' | 'decrypt' | 'sign' | 'verify' | 'inspect';

const TABS: { id: Tab; label: string; help: string }[] = [
  { id: 'generate', label: 'Make keys', help: 'A new key pair. Share the public key; keep the private key and its passphrase safe.' },
  { id: 'encrypt', label: 'Encrypt', help: 'Encrypt for one or more recipients using their PUBLIC keys. Optionally sign with your private key.' },
  { id: 'decrypt', label: 'Decrypt', help: 'Read a message sent to you, with your PRIVATE key. Add the sender’s public key to check their signature.' },
  { id: 'sign', label: 'Sign', help: 'Make a clear-signed message (readable text + signature) with your PRIVATE key.' },
  { id: 'verify', label: 'Verify', help: 'Check a clear-signed message against the sender’s PUBLIC key.' },
  { id: 'inspect', label: 'Inspect key', help: 'Show a key’s fingerprint, ID, algorithm, dates and user IDs.' },
];

export default function PgpToolView() {
  const [tab, setTab] = useState<Tab>('generate');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [kind, setKind] = useState<'ecc' | 'rsa4096'>('ecc');
  const [publicKey, setPublicKey] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [message, setMessage] = useState('');
  const [result, setResult] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setError('');
    setResult('');
    setNote('');
    setBusy(true);
    try {
      if (tab === 'generate') {
        const r = await pgpGenerate(name, email, passphrase, kind);
        setPublicKey(r.publicKey);
        setPrivateKey(r.privateKey);
        setResult(`${r.publicKey}\n${r.privateKey}`);
        setNote('Both keys were also filled into the key boxes of the other tabs.');
      } else if (tab === 'encrypt') {
        setResult(await pgpEncrypt(publicKey, message, privateKey.trim() ? { key: privateKey, passphrase } : undefined));
        if (privateKey.trim()) setNote('Encrypted and signed with your private key.');
      } else if (tab === 'decrypt') {
        const r = await pgpDecrypt(privateKey, passphrase, message, publicKey);
        setResult(r.text);
        setNote(r.signed);
      } else if (tab === 'sign') {
        setResult(await pgpSign(privateKey, passphrase, message));
      } else if (tab === 'verify') {
        const r = await pgpVerify(publicKey, message);
        setNote(r.ok ? '✓ Valid signature from this key; the text has not changed.' : `✗ Not valid${r.reason ? `: ${r.reason}` : ''}`);
        setResult(r.text);
      } else {
        setResult(await pgpInspect(publicKey || privateKey));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message.replace(/^Error[^:]*:\s*/, '') : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const showPublic = tab === 'encrypt' || tab === 'verify' || tab === 'inspect' || tab === 'decrypt';
  const showPrivate = tab === 'decrypt' || tab === 'sign' || tab === 'encrypt';
  const info = TABS.find((t) => t.id === tab)!;

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        <div className="seg" role="tablist" aria-label="Action">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'seg-active' : ''} onClick={() => { setTab(t.id); setResult(''); setError(''); setNote(''); }}>
              {t.label}
            </button>
          ))}
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>{info.help} Everything runs on this computer (OpenPGP.js).</p>
      </section>
      <div className="panes">
        <section className="pane rsa-pane">
          {tab === 'generate' && (
            <>
              <input className="option-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" aria-label="Name" />
              <input className="option-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email" />
              <select className="option-input" value={kind} onChange={(e) => setKind(e.target.value as 'ecc')} aria-label="Key type">
                <option value="ecc">Curve25519 (modern, fast, small)</option>
                <option value="rsa4096">RSA 4096 (widest compatibility, slow to make)</option>
              </select>
            </>
          )}
          {showPublic && (
            <>
              <label className="option-label">{tab === 'decrypt' ? 'Sender’s public key (optional, to check the signature)' : tab === 'inspect' ? 'Key (public or private)' : tab === 'encrypt' ? 'Recipient public key(s)' : 'Signer’s public key'}</label>
              <textarea className="code-textarea rsa-key" value={publicKey} onChange={(e) => setPublicKey(e.target.value)} placeholder="-----BEGIN PGP PUBLIC KEY BLOCK-----" spellCheck={false} />
            </>
          )}
          {showPrivate && (
            <>
              <label className="option-label">{tab === 'encrypt' ? 'Your private key (optional, to sign)' : 'Your private key'}</label>
              <textarea className="code-textarea rsa-key" value={privateKey} onChange={(e) => setPrivateKey(e.target.value)} placeholder="-----BEGIN PGP PRIVATE KEY BLOCK-----" spellCheck={false} />
            </>
          )}
          {(showPrivate || tab === 'generate') && (
            <input className="option-input" type="password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} placeholder={tab === 'generate' ? 'Passphrase to protect the private key (recommended)' : 'Private key passphrase'} autoComplete="new-password" aria-label="Passphrase" />
          )}
          {tab !== 'generate' && tab !== 'inspect' && (
            <>
              <label className="option-label">{tab === 'decrypt' ? 'Encrypted message' : tab === 'verify' ? 'Signed message' : 'Message'}</label>
              <textarea className="code-textarea rsa-msg" value={message} onChange={(e) => setMessage(e.target.value)} spellCheck={false} />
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
          {note && <div className={note.startsWith('✗') ? 'inline-error' : 'badge'} style={{ margin: '0 10px' }}>{note}</div>}
          <textarea className="code-textarea" readOnly value={result} spellCheck={false} aria-label="Result" />
        </section>
      </div>
    </div>
  );
}
