import { useEffect, useRef, useState } from 'react';
import { Camera, Circle, Download, Square, Video } from 'lucide-react';

interface Capture {
  url: string;
  kind: 'photo' | 'video';
  name: string;
}

export default function CameraRecorderView() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState('');
  const [audio, setAudio] = useState(true);
  const [active, setActive] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState('');
  const [captures, setCaptures] = useState<Capture[]>([]);

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setActive(false);
    setRecording(false);
  };

  useEffect(() => () => stop(), []);

  const start = async () => {
    setError('');
    try {
      stop();
      const stream = await navigator.mediaDevices.getUserMedia({ video: deviceId ? { deviceId: { exact: deviceId } } : true, audio });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setActive(true);
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices(list.filter((d) => d.kind === 'videoinput'));
    } catch (e) {
      setError(e instanceof Error ? `${e.name}: ${e.message}. Allow camera access in the browser and check no other app is using the camera.` : 'Camera could not be started.');
    }
  };

  const photo = () => {
    const v = videoRef.current;
    if (!v) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d')?.drawImage(v, 0, 0);
    c.toBlob((b) => {
      if (!b) return;
      setCaptures((list) => [{ url: URL.createObjectURL(b), kind: 'photo', name: `photo-${Date.now()}.png` }, ...list]);
    }, 'image/png');
  };

  const toggleRecord = () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    if (!streamRef.current) return;
    const type = ['video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
    const rec = new MediaRecorder(streamRef.current, type ? { mimeType: type } : undefined);
    chunksRef.current = [];
    rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: rec.mimeType });
      const ext = rec.mimeType.includes('mp4') ? 'mp4' : 'webm';
      setCaptures((list) => [{ url: URL.createObjectURL(blob), kind: 'video', name: `video-${Date.now()}.${ext}` }, ...list]);
    };
    rec.start(250);
    recorderRef.current = rec;
    setRecording(true);
  };

  return (
    <div className="tool-view">
      <section className="options-panel zpl-settings">
        <div className="zpl-toolbar">
          {!active ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={start}>
              <Video size={14} /> Start camera
            </button>
          ) : (
            <button type="button" className="btn btn-ghost btn-sm" onClick={stop}>
              <Square size={14} /> Stop camera
            </button>
          )}
          {devices.length > 1 && (
            <select className="option-input" style={{ width: 'auto' }} value={deviceId} onChange={(e) => setDeviceId(e.target.value)} aria-label="Camera">
              <option value="">Default camera</option>
              {devices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || 'Camera'}
                </option>
              ))}
            </select>
          )}
          <label className="zpl-inline">
            <input type="checkbox" checked={audio} onChange={(e) => setAudio(e.target.checked)} disabled={active} /> record sound
          </label>
          <span className="muted" style={{ fontSize: 12 }}>Nothing is uploaded; recordings stay in this browser until you download them.</span>
        </div>
      </section>
      {error && <div className="inline-error">{error}</div>}
      <div className="cam-grid">
        <section className="pane">
          <div className="zpl-stage cam-stage">
            <video ref={videoRef} className="cam-video" muted playsInline />
            {!active && <div className="muted cam-placeholder">Camera is off</div>}
            {recording && <span className="cam-rec">● REC</span>}
          </div>
          <div className="zpl-toolbar" style={{ padding: 10 }}>
            <button type="button" className="btn btn-ghost btn-sm" disabled={!active} onClick={photo}>
              <Camera size={14} /> Take photo
            </button>
            <button type="button" className={`btn btn-sm ${recording ? 'btn-primary' : 'btn-ghost'}`} disabled={!active} onClick={toggleRecord}>
              {recording ? <Square size={14} /> : <Circle size={14} />} {recording ? 'Stop recording' : 'Record video'}
            </button>
          </div>
        </section>
        <section className="size-table-card">
          <header>
            <div className="size-heading">Captures ({captures.length})</div>
          </header>
          <div className="cam-captures">
            {captures.length === 0 && <p className="muted" style={{ padding: 12, margin: 0 }}>Photos and videos you take appear here.</p>}
            {captures.map((c) => (
              <figure key={c.url} className="cam-capture">
                {c.kind === 'photo' ? <img src={c.url} alt="" /> : <video src={c.url} controls />}
                <a className="btn btn-ghost btn-sm" href={c.url} download={c.name}>
                  <Download size={14} /> {c.name}
                </a>
              </figure>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
