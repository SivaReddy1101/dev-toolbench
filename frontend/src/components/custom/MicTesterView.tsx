import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Play, Square } from 'lucide-react';

export default function MicTesterView() {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState('');
  const [running, setRunning] = useState(false);
  const [level, setLevel] = useState(0);
  const [peak, setPeak] = useState(0);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [recording, setRecording] = useState(false);
  const [clip, setClip] = useState('');
  const [processing, setProcessing] = useState(true);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const recRef = useRef<MediaRecorder | null>(null);

  const stop = () => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void ctxRef.current?.close();
    ctxRef.current = null;
    setRunning(false);
    setLevel(0);
  };
  useEffect(() => stop, []);

  const start = async (id = deviceId) => {
    stop();
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: id ? { exact: id } : undefined, echoCancellation: processing, noiseSuppression: processing, autoGainControl: processing },
      });
      streamRef.current = stream;
      const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
      setDevices(list);
      const track = stream.getAudioTracks()[0];
      const st = track.getSettings();
      setDeviceId(st.deviceId ?? '');
      setInfo(`${track.label || 'Microphone'} · ${st.sampleRate ? `${st.sampleRate / 1000} kHz` : ''}${st.channelCount ? ` · ${st.channelCount === 1 ? 'mono' : `${st.channelCount} channels`}` : ''}`);
      const ctx = new AudioContext();
      ctxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Float32Array(analyser.fftSize);
      let peakHold = 0;
      const draw = () => {
        analyser.getFloatTimeDomainData(data);
        let sum = 0;
        let max = 0;
        for (const v of data) {
          sum += v * v;
          max = Math.max(max, Math.abs(v));
        }
        const rms = Math.sqrt(sum / data.length);
        const db = 20 * Math.log10(Math.max(rms, 1e-5));
        const pct = Math.max(0, Math.min(1, (db + 60) / 60));
        setLevel(pct);
        peakHold = Math.max(peakHold * 0.995, max);
        setPeak(peakHold);
        const cv = canvasRef.current;
        if (cv) {
          const g = cv.getContext('2d')!;
          const w = (cv.width = cv.clientWidth);
          const h = (cv.height = 140);
          g.clearRect(0, 0, w, h);
          g.strokeStyle = getComputedStyle(cv).color;
          g.lineWidth = 2;
          g.beginPath();
          for (let i = 0; i < data.length; i += 4) {
            const x = (i / data.length) * w;
            const y = h / 2 + data[i] * (h / 2) * 0.95;
            if (i) g.lineTo(x, y);
            else g.moveTo(x, y);
          }
          g.stroke();
        }
        rafRef.current = requestAnimationFrame(draw);
      };
      draw();
      setRunning(true);
    } catch (e) {
      setError(e instanceof DOMException && e.name === 'NotAllowedError' ? 'Microphone permission was blocked. Allow it in the browser’s site settings and try again.' : e instanceof Error ? e.message : 'No microphone found.');
    }
  };

  const record = () => {
    if (!streamRef.current) return;
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(streamRef.current);
    recRef.current = rec;
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => {
      if (clip) URL.revokeObjectURL(clip);
      setClip(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })));
      setRecording(false);
    };
    rec.start();
    setRecording(true);
    window.setTimeout(() => rec.state === 'recording' && rec.stop(), 5000);
  };

  const verdict = !running ? '' : level < 0.15 ? 'Very quiet: speak, or check the input volume / mute switch.' : level > 0.92 ? 'Very loud: the sound may clip (distort). Lower the input volume.' : 'Picking up sound well.';
  const clipping = peak > 0.98;

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        {running ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={stop}><MicOff size={14} /> Stop</button>
        ) : (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => start()}><Mic size={14} /> Start microphone test</button>
        )}
        {devices.length > 1 && (
          <select className="option-input" style={{ maxWidth: 300 }} value={deviceId} onChange={(e) => { setDeviceId(e.target.value); void start(e.target.value); }} aria-label="Microphone">
            {devices.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || 'Microphone'}</option>)}
          </select>
        )}
        <label className="zpl-inline" title="Echo cancellation, noise suppression and automatic gain, as used in calls">
          <input type="checkbox" checked={processing} onChange={(e) => setProcessing(e.target.checked)} /> call processing
        </label>
        <span className="muted" style={{ fontSize: 12 }}>{info}</span>
      </section>
      {error && <div className="inline-error">{error}</div>}
      <section className="size-table-card dev-test-card">
        <div className="meter" aria-label="Input level">
          <div className="meter-fill" style={{ width: `${level * 100}%` }} />
          <div className="meter-peak" style={{ left: `${Math.min(100, peak * 100)}%` }} />
        </div>
        <div className="meter-scale"><span>quiet</span><span>good</span><span>loud</span></div>
        <canvas ref={canvasRef} className="wave-canvas" />
        <p className={clipping ? 'inline-error' : 'muted'} style={{ margin: 0 }}>{clipping ? 'Clipping detected: the signal hit the maximum. Lower the input volume.' : verdict || 'Press Start and speak. The bar should move into the middle when you talk normally.'}</p>
        {running && (
          <div className="zpl-toolbar">
            <button type="button" className="btn btn-ghost btn-sm" onClick={record} disabled={recording}>
              {recording ? <><Square size={14} /> Recording 5 s…</> : <><Play size={14} /> Record 5 s and play back</>}
            </button>
            {clip && <audio src={clip} controls autoPlay />}
          </div>
        )}
      </section>
      <p className="muted" style={{ fontSize: 12 }}>Sound stays on this computer. Nothing is uploaded or saved.</p>
    </div>
  );
}
