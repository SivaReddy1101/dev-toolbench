import { useEffect, useRef, useState } from 'react';
import { Volume2, Square } from 'lucide-react';

type Channel = 'left' | 'right' | 'both';
type Sound = 'voice' | 'tone' | 'sweep' | 'noise';

export default function SpeakerTesterView() {
  const ctxRef = useRef<AudioContext | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const [playing, setPlaying] = useState<string>('');
  const [sound, setSound] = useState<Sound>('voice');
  const [freq, setFreq] = useState(440);
  const [volume, setVolume] = useState(0.5);
  const [outputs, setOutputs] = useState<MediaDeviceInfo[]>([]);

  useEffect(() => {
    navigator.mediaDevices?.enumerateDevices().then((d) => setOutputs(d.filter((x) => x.kind === 'audiooutput'))).catch(() => undefined);
    return () => {
      stopRef.current?.();
      void ctxRef.current?.close();
    };
  }, []);

  const stop = () => {
    stopRef.current?.();
    stopRef.current = null;
    setPlaying('');
  };

  const play = (ch: Channel) => {
    stop();
    const ctx = (ctxRef.current ??= new AudioContext());
    void ctx.resume();
    const label = `${ch}-${sound}`;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    const pan = ctx.createStereoPanner();
    pan.pan.value = ch === 'left' ? -1 : ch === 'right' ? 1 : 0;
    gain.connect(pan).connect(ctx.destination);
    const now = ctx.currentTime;
    const nodes: AudioScheduledSourceNode[] = [];
    let duration = 2;

    if (sound === 'tone' || sound === 'voice') {
      // "voice": three rising beeps so it is easy to tell which side is playing
      const beeps = sound === 'voice' ? [523, 659, 784] : [freq];
      duration = sound === 'voice' ? 1.6 : 2;
      beeps.forEach((f, i) => {
        const o = ctx.createOscillator();
        const env = ctx.createGain();
        o.frequency.value = f;
        o.type = 'sine';
        const t0 = now + (sound === 'voice' ? i * 0.45 : 0);
        const len = sound === 'voice' ? 0.35 : duration;
        env.gain.setValueAtTime(0, t0);
        env.gain.linearRampToValueAtTime(1, t0 + 0.02);
        env.gain.setValueAtTime(1, t0 + len - 0.05);
        env.gain.linearRampToValueAtTime(0, t0 + len);
        o.connect(env).connect(gain);
        o.start(t0);
        o.stop(t0 + len);
        nodes.push(o);
      });
    } else if (sound === 'sweep') {
      duration = 6;
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(20, now);
      o.frequency.exponentialRampToValueAtTime(20000, now + duration);
      o.connect(gain);
      o.start(now);
      o.stop(now + duration);
      nodes.push(o);
    } else {
      duration = 2;
      const buf = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(gain);
      src.start(now);
      nodes.push(src);
    }
    const timer = window.setTimeout(() => setPlaying(''), duration * 1000 + 100);
    stopRef.current = () => {
      window.clearTimeout(timer);
      nodes.forEach((n) => {
        try {
          n.stop();
        } catch {
          // already stopped
        }
      });
      gain.disconnect();
    };
    setPlaying(label);
  };

  const Btn = ({ ch, label }: { ch: Channel; label: string }) => (
    <button type="button" className={`speaker-btn ${playing.startsWith(ch) ? 'is-playing' : ''}`} onClick={() => (playing.startsWith(ch) ? stop() : play(ch))}>
      <Volume2 size={28} />
      <span>{label}</span>
    </button>
  );

  return (
    <div className="tool-view">
      <section className="options-panel cmd-toolbar">
        <div className="seg">
          {([['voice', 'Beeps'], ['tone', 'Tone'], ['sweep', 'Sweep 20 Hz–20 kHz'], ['noise', 'White noise']] as [Sound, string][]).map(([v, l]) => (
            <button key={v} type="button" className={sound === v ? 'seg-active' : ''} onClick={() => setSound(v)}>{l}</button>
          ))}
        </div>
        {sound === 'tone' && (
          <label className="zpl-inline">
            <input type="range" min={50} max={15000} step={10} value={freq} onChange={(e) => setFreq(Number(e.target.value))} /> {freq} Hz
          </label>
        )}
        <label className="zpl-inline">
          Volume <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} />
        </label>
        {playing && <button type="button" className="btn btn-ghost btn-sm" onClick={stop}><Square size={14} /> Stop</button>}
      </section>
      <section className="speaker-stage">
        <Btn ch="left" label="Left" />
        <Btn ch="both" label="Both" />
        <Btn ch="right" label="Right" />
      </section>
      <p className="muted" style={{ fontSize: 12.5 }}>
        Press Left: you should hear it only in the left speaker or ear. If Left and Right are swapped, your headphones are on the wrong way or the channels are reversed in the sound settings. The sweep shows the range you (and your speakers) can hear: most adults stop hearing it somewhere between 12 and 17 kHz.
        {outputs.length > 1 && ` Sound plays on the default output device; ${outputs.length} outputs are available (change it in the system sound settings).`}
      </p>
      <p className="muted" style={{ fontSize: 12 }}>Start at a low volume, especially with headphones.</p>
    </div>
  );
}
