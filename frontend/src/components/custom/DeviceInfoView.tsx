import { useEffect, useState } from 'react';
import { CopyButton } from '../CopyButton';

interface Row {
  label: string;
  value: string;
}

function collect(): { title: string; rows: Row[] }[] {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean };
    userAgentData?: { platform?: string; mobile?: boolean; brands?: { brand: string; version: string }[] };
  };
  const mq = (q: string) => window.matchMedia(q).matches;
  const yesNo = (b: boolean | undefined) => (b === undefined ? 'unknown' : b ? 'yes' : 'no');
  return [
    {
      title: 'Screen',
      rows: [
        { label: 'Screen size', value: `${screen.width} × ${screen.height}` },
        { label: 'Available (minus taskbar)', value: `${screen.availWidth} × ${screen.availHeight}` },
        { label: 'Window (viewport)', value: `${window.innerWidth} × ${window.innerHeight}` },
        { label: 'Device pixel ratio', value: String(window.devicePixelRatio) },
        { label: 'Physical pixels', value: `${Math.round(screen.width * devicePixelRatio)} × ${Math.round(screen.height * devicePixelRatio)}` },
        { label: 'Colour depth', value: `${screen.colorDepth}-bit` },
        { label: 'Orientation', value: screen.orientation?.type ?? 'unknown' },
        { label: 'Prefers dark mode', value: yesNo(mq('(prefers-color-scheme: dark)')) },
        { label: 'Prefers reduced motion', value: yesNo(mq('(prefers-reduced-motion: reduce)')) },
        { label: 'HDR display', value: yesNo(mq('(dynamic-range: high)')) },
      ],
    },
    {
      title: 'Device',
      rows: [
        { label: 'Platform', value: nav.userAgentData?.platform || navigator.platform || 'unknown' },
        { label: 'Mobile', value: yesNo(nav.userAgentData?.mobile) },
        { label: 'CPU cores (logical)', value: String(navigator.hardwareConcurrency ?? 'unknown') },
        { label: 'Memory (approx.)', value: nav.deviceMemory ? `${nav.deviceMemory} GB or more` : 'not reported' },
        { label: 'Touch points', value: String(navigator.maxTouchPoints) },
        { label: 'Pointer', value: mq('(pointer: fine)') ? 'mouse / trackpad' : mq('(pointer: coarse)') ? 'touch' : 'none' },
      ],
    },
    {
      title: 'Browser',
      rows: [
        { label: 'Browser', value: nav.userAgentData?.brands?.filter((b) => !/not.?a.?brand/i.test(b.brand)).map((b) => `${b.brand} ${b.version}`).join(', ') || 'see user agent' },
        { label: 'User agent', value: navigator.userAgent },
        { label: 'Language', value: navigator.language },
        { label: 'All languages', value: (navigator.languages ?? []).join(', ') },
        { label: 'Cookies enabled', value: yesNo(navigator.cookieEnabled) },
        { label: 'Do Not Track', value: navigator.doNotTrack ?? 'not set' },
        { label: 'PDF viewer built in', value: yesNo((navigator as Navigator & { pdfViewerEnabled?: boolean }).pdfViewerEnabled) },
      ],
    },
    {
      title: 'Time & network',
      rows: [
        { label: 'Time zone', value: Intl.DateTimeFormat().resolvedOptions().timeZone },
        { label: 'UTC offset', value: `UTC${-new Date().getTimezoneOffset() >= 0 ? '+' : '-'}${String(Math.floor(Math.abs(new Date().getTimezoneOffset()) / 60)).padStart(2, '0')}:${String(Math.abs(new Date().getTimezoneOffset()) % 60).padStart(2, '0')}` },
        { label: 'Local time', value: new Date().toString() },
        { label: 'Online', value: yesNo(navigator.onLine) },
        { label: 'Connection type', value: nav.connection?.effectiveType ?? 'not reported' },
        { label: 'Downlink estimate', value: nav.connection?.downlink ? `${nav.connection.downlink} Mbit/s` : 'not reported' },
        { label: 'Round-trip estimate', value: nav.connection?.rtt !== undefined ? `${nav.connection.rtt} ms` : 'not reported' },
      ],
    },
  ];
}

export default function DeviceInfoView() {
  const [sections, setSections] = useState(collect);
  useEffect(() => {
    const update = () => setSections(collect());
    window.addEventListener('resize', update);
    const id = window.setInterval(update, 1000);
    return () => {
      window.removeEventListener('resize', update);
      window.clearInterval(id);
    };
  }, []);
  const all = sections.map((s) => `[${s.title}]\n${s.rows.map((r) => `${r.label}: ${r.value}`).join('\n')}`).join('\n\n');
  return (
    <div className="tool-view">
      <div className="zpl-toolbar">
        <CopyButton text={all} label="Copy all as text" primary />
        <span className="muted" style={{ fontSize: 12.5, alignSelf: 'center' }}>Updates live as you resize the window. Nothing is sent anywhere.</span>
      </div>
      <div className="info-grid">
        {sections.map((s) => (
          <section key={s.title} className="size-table-card">
            <header>
              <div className="size-heading">{s.title}</div>
            </header>
            <table className="data-table size-table info-table">
              <tbody>
                {s.rows.map((r) => (
                  <tr key={r.label}>
                    <td className="muted">{r.label}</td>
                    <td className="info-value">{r.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>
    </div>
  );
}
