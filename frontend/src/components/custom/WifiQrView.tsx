import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer } from 'lucide-react';
import { CopyButton } from '../CopyButton';

type Security = 'WPA' | 'WEP' | 'nopass' | 'SAE';

/** Escape \ ; , " : as the Wi-Fi QR format requires. */
function esc(value: string): string {
  return value.replace(/([\\;,":])/g, '\\$1');
}

export function wifiPayload(ssid: string, password: string, security: Security, hidden: boolean): string {
  const parts = [`T:${security === 'SAE' ? 'SAE' : security}`, `S:${esc(ssid)}`];
  if (security !== 'nopass') parts.push(`P:${esc(password)}`);
  if (hidden) parts.push('H:true');
  return `WIFI:${parts.join(';')};;`;
}

export default function WifiQrView() {
  const [ssid, setSsid] = useState('Guest Wi-Fi');
  const [password, setPassword] = useState('');
  const [security, setSecurity] = useState<Security>('WPA');
  const [hidden, setHidden] = useState(false);
  const [size, setSize] = useState(320);
  const [fg, setFg] = useState('#000000');
  const [bg, setBg] = useState('#ffffff');
  const [url, setUrl] = useState('');
  const [show, setShow] = useState(false);

  const payload = wifiPayload(ssid, password, security, hidden);
  const problem = !ssid ? 'Enter the network name.' : security !== 'nopass' && !password ? 'Enter the Wi-Fi password.' : security === 'WPA' && password.length < 8 ? 'WPA passwords are at least 8 characters.' : '';

  useEffect(() => {
    if (problem) {
      setUrl('');
      return;
    }
    QRCode.toDataURL(payload, { width: size, margin: 2, errorCorrectionLevel: 'M', color: { dark: fg, light: bg } })
      .then(setUrl)
      .catch(() => setUrl(''));
  }, [payload, size, fg, bg, problem]);

  const print = () => {
    const w = window.open('', '_blank', 'width=480,height=640');
    if (!w) return;
    w.document.write(`<title>Wi-Fi</title><body style="font-family:sans-serif;text-align:center;padding:40px"><h1>Wi-Fi</h1><img src="${url}" style="width:300px"><p style="font-size:20px"><b>${ssid.replace(/</g, '&lt;')}</b></p>${security !== 'nopass' ? `<p>Password: <code style="font-size:18px">${password.replace(/</g, '&lt;')}</code></p>` : ''}<p style="color:#666">Point your phone camera at the code to join.</p></body>`);
    w.document.close();
    w.focus();
    w.print();
  };

  return (
    <div className="tool-view">
      <div className="panes">
        <section className="options-panel zpl-settings">
          <div className="zpl-setting-row">
            <span className="option-label">Network name (SSID)</span>
            <input className="option-input" aria-label="Network name (SSID)" value={ssid} onChange={(e) => setSsid(e.target.value)} />
          </div>
          <div className="zpl-setting-row">
            <span className="option-label">Security</span>
            <select className="option-input" aria-label="Security" value={security} onChange={(e) => setSecurity(e.target.value as Security)}>
              <option value="WPA">WPA / WPA2 (most networks)</option>
              <option value="SAE">WPA3 only</option>
              <option value="WEP">WEP (old)</option>
              <option value="nopass">No password (open)</option>
            </select>
          </div>
          {security !== 'nopass' && (
            <div className="zpl-setting-row">
              <span className="option-label">Password</span>
              <div className="zpl-size">
                <input className="option-input" style={{ width: 220 }} type={show ? 'text' : 'password'} aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" />
                <label className="zpl-inline">
                  <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> show
                </label>
              </div>
            </div>
          )}
          <label className="zpl-setting-row option-checkbox">
            <span className="option-label">Hidden network</span>
            <span className="zpl-inline">
              <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} /> the network does not broadcast its name
            </span>
          </label>
          <div className="zpl-setting-row">
            <span className="option-label">Size & colours</span>
            <div className="zpl-size">
              <input className="option-input" aria-label="Size in pixels" type="number" min={128} max={2048} step={32} value={size} onChange={(e) => setSize(Math.max(128, Number(e.target.value) || 320))} />
              <span className="muted">px</span>
              <input type="color" className="bc-colour" value={fg} onChange={(e) => setFg(e.target.value)} aria-label="Foreground" />
              <input type="color" className="bc-colour" value={bg} onChange={(e) => setBg(e.target.value)} aria-label="Background" />
            </div>
          </div>
          <div className="zpl-setting-row">
            <span className="option-label">QR content</span>
            <div className="zpl-size">
              <code className="cmd-code">{payload}</code>
              <CopyButton text={payload} label="" />
            </div>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: 12 }}>The code is made on this computer; the password is never sent anywhere.</p>
        </section>
        <section className="pane">
          <div className="zpl-stage">
            {problem ? <div className="muted">{problem}</div> : url && <img src={url} alt={`Wi-Fi QR code for ${ssid}`} style={{ maxWidth: '100%' }} />}
          </div>
          <div className="zpl-toolbar" style={{ padding: 10 }}>
            <a className={`btn btn-primary btn-sm ${url ? '' : 'disabled'}`} href={url || undefined} download={`wifi-${ssid.replace(/\W+/g, '-')}.png`}>
              <Download size={14} /> PNG
            </a>
            <button type="button" className="btn btn-ghost btn-sm" disabled={!url} onClick={print}>
              <Printer size={14} /> Print card
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
