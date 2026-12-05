import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Download, FlipHorizontal } from 'lucide-react';

interface Stats {
  label: string;
  width: number;
  height: number;
  fps: number;
  measuredFps: number;
  facing?: string;
}

export default function CameraTesterView() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState('');
  const [quality, setQuality] = useState<'auto' | '720' | '1080' | '2160'>('1080');
  const [mirror, setMirror] = useState(true);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');
  const [shot, setShot] = useState('');

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStats(null);
  };
  useEffect(() => stop, []);

  const start = async (id = deviceId, q = quality) => {
    stop();
    setError('');
    const size = q === 'auto' ? {} : { width: { ideal: { '720': 1280, '1080': 1920, '2160': 3840 }[q] }, height: { ideal: { '720': 720, '1080': 1080, '2160': 2160 }[q] } };
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { deviceId: id ? { exact: id } : undefined, frameRate: { ideal: 60 }, ...size } });
      streamRef.current = stream;
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      setDevices((await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'));
      const track = stream.getVideoTracks()[0];
      const st = track.getSettings();
      setDeviceId(st.deviceId ?? '');
      const base: Stats = { label: track.label || 'Camera', width: st.width ?? v.videoWidth, height: st.height ?? v.videoHeight, fps: st.frameRate ?? 0, measuredFps: 0, facing: st.facingMode };
      setStats(base);
      // measure real frames per second for 2 seconds
      if ('requestVideoFrameCallback' in v) {
        let frames = 0;
        const t0 = performance.now();
        const count = () => {
          frames++;
          if (performance.now() - t0 < 2000) (v as HTMLVideoElement & { requestVideoFrameCallback: (cb: () => void) => void }).requestVideoFrameCallback(count);
          else setStats((s) => (s ? { ...s, measuredFps: Math.round((frames * 1000) / (performance.now() - t0)) } : s));
        };
        (v as HTMLVideoElement & { requestVideoFrameCallback: (cb: () => void) => void }).requestVideoFrameCallback(count);
      }
    } catch (e) {
      setError(e instanceof DOMException && e.name === 'NotAllowedError' ? 'Camera permission was blocked. Allow it in the browser’s site settings.' : e instanceof DOMException && e.name === 'NotReadableError' ? 'The camera is in use by another app (Teams, Zoom…). Close it and try again.' : e instanceof Error ? e.message : 'No camera found.');
    }
  };

  const snapshot = () => {
    const v = videoRef.current;
    if (!v) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const g = c.getContext('2d')!;
    if (mirror) {
      g.translate(c.width, 0);
      g.scale(-1, 1);
    }
    g.drawImage(v, 0, 0);
    setShot(c.toDataURL('image/png'));
  };

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        {stats ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={stop}><CameraOff size={14} /> Stop</button>
        ) : (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => start()}><Camera size={14} /> Start camera test</button>
        )}
        {devices.length > 1 && (
          <select className="option-input" style={{ maxWidth: 280 }} value={deviceId} onChange={(e) => { setDeviceId(e.target.value); void start(e.target.value); }} aria-label="Camera">
            {devices.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || 'Camera'}</option>)}
          </select>
        )}
        <select className="option-input" style={{ maxWidth: 150 }} value={quality} onChange={(e) => { const q = e.target.value as typeof quality; setQuality(q); if (stats) void start(deviceId, q); }} aria-label="Resolution">
          <option value="auto">Camera default</option>
          <option value="720">Try 720p</option>
          <option value="1080">Try 1080p</option>
          <option value="2160">Try 4K</option>
        </select>
        <button type="button" className={`btn btn-sm ${mirror ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMirror(!mirror)} title="Mirror like a video call preview"><FlipHorizontal size={14} /> Mirror</button>
        {stats && <button type="button" className="btn btn-ghost btn-sm" onClick={snapshot}>Snapshot</button>}
      </section>
      {error && <div className="inline-error">{error}</div>}
      <div className="panes">
        <section className="pane cam-stage">
          <video ref={videoRef} muted playsInline className="cam-video" style={{ transform: mirror ? 'scaleX(-1)' : undefined, display: stats ? 'block' : 'none' }} />
          {!stats && <p className="muted" style={{ padding: 20 }}>Press Start. Your browser asks for permission; the picture stays on this computer.</p>}
        </section>
        {stats && (
          <section className="size-table-card">
            <header><div className="size-heading">{stats.label}</div></header>
            <table className="data-table size-table">
              <tbody>
                <tr><td className="muted">Resolution</td><td>{stats.width} × {stats.height} {stats.height >= 2160 ? '(4K)' : stats.height >= 1080 ? '(Full HD)' : stats.height >= 720 ? '(HD)' : '(SD)'}</td></tr>
                <tr><td className="muted">Frame rate (reported)</td><td>{stats.fps ? `${Math.round(stats.fps)} fps` : '—'}</td></tr>
                <tr><td className="muted">Frame rate (measured)</td><td>{stats.measuredFps ? `${stats.measuredFps} fps${stats.measuredFps < 20 ? ' · low: check lighting or USB port' : ''}` : 'measuring…'}</td></tr>
                <tr><td className="muted">Aspect ratio</td><td>{(stats.width / stats.height).toFixed(2)}</td></tr>
                {stats.facing && <tr><td className="muted">Facing</td><td>{stats.facing}</td></tr>}
              </tbody>
            </table>
            {shot && (
              <div style={{ padding: 10 }}>
                <img src={shot} alt="Snapshot" style={{ maxWidth: '100%', borderRadius: 8 }} />
                <a className="btn btn-ghost btn-sm" href={shot} download="camera-snapshot.png"><Download size={14} /> Save snapshot</a>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
